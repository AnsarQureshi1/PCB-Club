// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/*
 * @title  FranchiseAuction
 * @notice Auction system where franchises are auctioned and minted as NFTs to winners
 */

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol"; // Prevents reentrancy attacks
import "@openzeppelin/contracts/access/Ownable.sol";        // Access control (owner only functions)
import "@openzeppelin/contracts/utils/Pausable.sol";        // Emergency pause functionality
import "./FranchiseNFT.sol";                                // NFT contract for minting franchises

contract FranchiseAuction is ReentrancyGuard, Ownable, Pausable {

    // ─────────────────────────────────────────────────────────────
    // STRUCT
    // ─────────────────────────────────────────────────────────────

    struct Franchise {
        uint256 id;                // Unique ID of franchise
        string  name;             // Name (must be unique)
        uint256 seasonId;         // Season (e.g., PSL 9)
        bool    auctionActive;    // Is auction still live?
        bool    minted;           // Has NFT already been minted?
        uint256 listingPrice;     // Minimum starting bid
        uint256 auctionDeadline;  // Timestamp when auction ends
    }

    // ─────────────────────────────────────────────────────────────
    // STATE VARIABLES
    // ─────────────────────────────────────────────────────────────

    uint256 public franchiseCount; // Total franchises created

    mapping(uint256 => Franchise) private _franchises; // Stores all franchises
    mapping(uint256 => bool)      public  franchiseExists; // Existence check
    mapping(bytes32  => bool)     public  franchiseNameExists; // Prevent duplicate names

    mapping(uint256 => address) public highestBidder; // Current highest bidder per franchise
    mapping(uint256 => uint256) public highestBid;    // Current highest bid amount

    mapping(address => uint256) public pendingRefunds; // Tracks refundable ETH for outbid users

    uint256 public ownerRevenue; // Total ETH earned from auctions

    FranchiseNFT public immutable nft; // NFT contract reference

    // ─────────────────────────────────────────────────────────────
    // EVENTS
    // ─────────────────────────────────────────────────────────────

    event FranchiseCreated(
        uint256 indexed id,
        uint256 indexed seasonId,
        string  name,
        uint256 listingPrice,
        uint256 deadline
    );

    event FranchiseUpdated(
        uint256 indexed id,
        uint256 deadline
    );

    event FranchiseDeleted(uint256 indexed id, string name);

    event BidPlaced(
        uint256 indexed franchiseId,
        address indexed bidder,
        uint256 amount,
        uint256 previousHighestBid
    );

    event AuctionClosed(
        uint256 indexed franchiseId,
        address indexed winner,
        uint256 indexed tokenId,
        uint256 finalBid
    );

    event AuctionClosedNoBids(uint256 indexed franchiseId);

    event RefundWithdrawn(address indexed bidder, uint256 amount);
    event OwnerRevenueWithdrawn(address indexed to, uint256 amount);

    // ─────────────────────────────────────────────────────────────
    // CUSTOM ERRORS (Gas-efficient revert reasons)
    // ─────────────────────────────────────────────────────────────

    error InvalidFranchise(uint256 id);
    error AuctionNotActive(uint256 id);
    error AuctionDeadlineNotReached(uint256 id, uint256 deadline, uint256 currentTime);
    error DeadlineMustBeInFuture(uint256 provided, uint256 minAccepted);
    error NewDeadlineMustExceedCurrent(uint256 provided, uint256 current);
    error BidTooLow(uint256 sent);
    error OwnerCannotBid();
    error BidsExistCannotModify(uint256 id);
    error NameAlreadyTaken(string name);
    error NameRequired();
    error RoyaltyTooHigh(uint16 provided, uint16 max);
    error NothingToWithdraw();
    error ETHTransferFailed(address to, uint256 amount);
    error AlreadyMinted(uint256 id);
    error ZeroAddress();
    error DirectETHNotAllowed();

    // ─────────────────────────────────────────────────────────────
    // CONSTRUCTOR
    // ─────────────────────────────────────────────────────────────

    /**
     * @param admin      Contract owner (e.g., PCB multisig)
     * @param nftAddress Address of deployed FranchiseNFT contract
     */
    constructor(address admin, address nftAddress) Ownable(admin) {
        if (nftAddress == address(0)) revert ZeroAddress();
        nft = FranchiseNFT(nftAddress);
    }

    // ─────────────────────────────────────────────────────────────
    // MODIFIERS
    // ─────────────────────────────────────────────────────────────

    modifier mustExist(uint256 franchiseId) {
        if (!franchiseExists[franchiseId]) revert InvalidFranchise(franchiseId);
        _;
    }

    // ─────────────────────────────────────────────────────────────
    // CREATE FRANCHISE
    // ─────────────────────────────────────────────────────────────

    /**
     * @notice Owner creates a new franchise auction
     */
    function createFranchise(
        string  calldata name,
        uint256 seasonId,
        uint256 listingPrice,
        uint256 deadline
    ) external onlyOwner {
        // Basic validations
        if (bytes(name).length == 0)    revert NameRequired();
        if (listingPrice == 0)          revert BidTooLow(listingPrice);
        if (deadline <= block.timestamp)
            revert DeadlineMustBeInFuture(deadline, block.timestamp + 1);

        // Ensure unique name
        bytes32 nameHash = keccak256(abi.encodePacked(name));
        if (franchiseNameExists[nameHash]) revert NameAlreadyTaken(name);
        franchiseNameExists[nameHash] = true;

        // Create new franchise
        uint256 id = ++franchiseCount;
        _franchises[id] = Franchise({
            id:              id,
            name:            name,
            seasonId:        seasonId,
            auctionActive:   true,
            minted:          false,
            listingPrice:    listingPrice,
            auctionDeadline: deadline
        });
        franchiseExists[id] = true;

        emit FranchiseCreated(id, seasonId, name, listingPrice, deadline);
    }

    // ─────────────────────────────────────────────────────────────
    // UPDATE / DELETE
    // ─────────────────────────────────────────────────────────────

    function updateFranchise(
        uint256 franchiseId,
        uint256 newDeadline
    ) external onlyOwner mustExist(franchiseId) {
        Franchise storage f = _franchises[franchiseId];

        if (!f.auctionActive) revert AuctionNotActive(franchiseId);

        // Only allow extending deadline
        if (newDeadline > 0) {
            if (newDeadline <= f.auctionDeadline)
                revert NewDeadlineMustExceedCurrent(newDeadline, f.auctionDeadline);
            f.auctionDeadline = newDeadline;
        }

        emit FranchiseUpdated(franchiseId, f.auctionDeadline);
    }

    function deleteFranchise(uint256 franchiseId)
        external
        onlyOwner
        mustExist(franchiseId)
    {
        Franchise storage f = _franchises[franchiseId];

        if (!f.auctionActive)            revert AuctionNotActive(franchiseId);
        if (highestBid[franchiseId] > 0) revert BidsExistCannotModify(franchiseId);

        // Free name for reuse
        franchiseNameExists[keccak256(abi.encodePacked(f.name))] = false;

        string memory deletedName = f.name;

        // Cleanup storage
        delete _franchises[franchiseId];   
        delete franchiseExists[franchiseId];
        delete highestBidder[franchiseId];
        delete highestBid[franchiseId];

        emit FranchiseDeleted(franchiseId, deletedName);
    }

    // ─────────────────────────────────────────────────────────────
    // BIDDING LOGIC
    // ─────────────────────────────────────────────────────────────

    function bid(uint256 franchiseId)
        external
        payable
        nonReentrant
        whenNotPaused
        mustExist(franchiseId)
    {
        Franchise storage f = _franchises[franchiseId];

        if (!f.auctionActive)                     revert AuctionNotActive(franchiseId);
        if (block.timestamp >= f.auctionDeadline) revert AuctionNotActive(franchiseId);
        if (msg.sender == owner())                revert OwnerCannotBid();

        uint256 currentHighest = highestBid[franchiseId];

        // Minimum bid logic
        uint256 minBid = currentHighest == 0 ? f.listingPrice : currentHighest;
        if (msg.value <= minBid) revert BidTooLow(msg.value);

        address previousBidder = highestBidder[franchiseId];

        // Refund previous highest bidder
        if (previousBidder != address(0)) {
            pendingRefunds[previousBidder] += currentHighest;
        }

        // Update highest bid
        highestBidder[franchiseId] = msg.sender;
        highestBid[franchiseId]    = msg.value;

        emit BidPlaced(franchiseId, msg.sender, msg.value, currentHighest);
    }

    // ─────────────────────────────────────────────────────────────
    // AUCTION CLOSURE
    // ─────────────────────────────────────────────────────────────

    function closeAuction(uint256 franchiseId)
        external
        onlyOwner
        nonReentrant
        mustExist(franchiseId)
    {
        Franchise storage f = _franchises[franchiseId];

        if (!f.auctionActive) revert AuctionNotActive(franchiseId);
        if (block.timestamp < f.auctionDeadline)
            revert AuctionDeadlineNotReached(franchiseId, f.auctionDeadline, block.timestamp);
        if (f.minted) revert AlreadyMinted(franchiseId);

        f.auctionActive = false;

        address winner     = highestBidder[franchiseId];
        uint256 winningBid = highestBid[franchiseId];

        // No bids case
        if (winner == address(0) || winningBid == 0) {
            emit AuctionClosedNoBids(franchiseId);
            return;
        }

        // Mint NFT to winner
        uint256 tokenId = nft.mintPosition(winner, franchiseId, f.name);
        f.minted = true;

        // Add revenue
        ownerRevenue += winningBid;

        emit AuctionClosed(franchiseId, winner, tokenId, winningBid);
    }

    // ─────────────────────────────────────────────────────────────
    // WITHDRAWALS
    // ─────────────────────────────────────────────────────────────

    function withdrawRefund() external nonReentrant {
        uint256 amount = pendingRefunds[msg.sender];

        if (amount == 0) revert NothingToWithdraw();

        pendingRefunds[msg.sender] = 0;
        _safeTransferETH(msg.sender, amount);

        emit RefundWithdrawn(msg.sender, amount);
    }

    function withdrawOwnerRevenue() external onlyOwner nonReentrant {
        uint256 amount = ownerRevenue;

        if (amount == 0) revert NothingToWithdraw();

        ownerRevenue = 0;
        _safeTransferETH(msg.sender, amount);

        emit OwnerRevenueWithdrawn(msg.sender, amount);
    }

    // ─────────────────────────────────────────────────────────────
    // VIEW FUNCTIONS
    // ─────────────────────────────────────────────────────────────

    function getFranchise(uint256 franchiseId)
        external
        view
        mustExist(franchiseId)
        returns (Franchise memory)
    {
        return _franchises[franchiseId];
    }

    function getAllFranchises() external view returns (Franchise[] memory) {
        uint256 count;

        // Count valid franchises
        for (uint256 i = 1; i <= franchiseCount; i++) {
            if (franchiseExists[i]) count++;
        }

        Franchise[] memory result = new Franchise[](count);
        uint256 idx;

        // Populate array
        for (uint256 i = 1; i <= franchiseCount; i++) {
            if (franchiseExists[i]) result[idx++] = _franchises[i];
        }

        return result;
    }

    function getFranchisesBySeason(uint256 seasonId)
        external
        view
        returns (Franchise[] memory)
    {
        uint256 count;

        for (uint256 i = 1; i <= franchiseCount; i++) {
            if (franchiseExists[i] && _franchises[i].seasonId == seasonId) count++;
        }

        Franchise[] memory result = new Franchise[](count);
        uint256 idx;

        for (uint256 i = 1; i <= franchiseCount; i++) {
            if (franchiseExists[i] && _franchises[i].seasonId == seasonId)
                result[idx++] = _franchises[i];
        }

        return result;
    }

    function getLeadingBid(uint256 franchiseId)
        external
        view
        mustExist(franchiseId)
        returns (address bidder, uint256 amount)
    {
        return (highestBidder[franchiseId], highestBid[franchiseId]);
    }

    function timeRemaining(uint256 franchiseId) external view returns (uint256) {
        if (!franchiseExists[franchiseId]) return 0;

        Franchise storage f = _franchises[franchiseId];

        if (!f.auctionActive || block.timestamp >= f.auctionDeadline) return 0;

        return f.auctionDeadline - block.timestamp;
    }

    function isAuctionLive(uint256 franchiseId) external view returns (bool) {
        if (!franchiseExists[franchiseId]) return false;

        Franchise storage f = _franchises[franchiseId];

        return f.auctionActive && block.timestamp < f.auctionDeadline;
    }

    // ─────────────────────────────────────────────────────────────
    // ADMIN CONTROLS
    // ─────────────────────────────────────────────────────────────

    function pause()   external onlyOwner { _pause(); }
    function unpause() external onlyOwner { _unpause(); }

    // ─────────────────────────────────────────────────────────────
    // INTERNAL HELPERS
    // ─────────────────────────────────────────────────────────────

    function _safeTransferETH(address to, uint256 amount) internal {
        (bool ok, ) = to.call{value: amount}("");
        if (!ok) revert ETHTransferFailed(to, amount);
    }

    
    receive() external payable { revert DirectETHNotAllowed(); }
    fallback() external payable { revert DirectETHNotAllowed(); }
}