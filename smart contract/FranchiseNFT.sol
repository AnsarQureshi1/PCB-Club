// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

// Standard ERC721 NFT implementation
import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
// Access control (onlyOwner)
import "@openzeppelin/contracts/access/Ownable.sol";
// Utility for converting uint256 to string
import "@openzeppelin/contracts/utils/Strings.sol";

// Custom SVG generator (on-chain visuals)
import "./FranchiseSVG.sol"; 
// Base64 encoder for metadata
import "./Base64.sol";

/**
 * @title FranchiseNFT
 * @notice NFT contract representing ownership of a franchise won via auction
 */
contract FranchiseNFT is ERC721, Ownable {
    using Strings for uint256;

    // ─────────────────────────────────────────────────────────────
    // STATE VARIABLES
    // ─────────────────────────────────────────────────────────────

    uint256 public nextTokenId; // Auto-incrementing token ID

    /**
     * @dev Stores metadata for each NFT
     */
    struct FranchisePosition {
        uint256 franchiseId;   // Reference to auction franchise ID
        string  name;          // Franchise name
        address originalOwner; // First owner (auction winner)
        uint256 createdAt;     // Timestamp of mint
    }

    // tokenId => position data
    mapping(uint256 => FranchisePosition) public positions;

    address public auction; // Authorized auction contract

    // ─────────────────────────────────────────────────────────────
    // EVENTS
    // ─────────────────────────────────────────────────────────────

    event AuctionSet(address indexed auction);
    event PositionMinted(uint256 indexed tokenId, uint256 indexed franchiseId, address indexed to);

    // ─────────────────────────────────────────────────────────────
    // MODIFIERS
    // ─────────────────────────────────────────────────────────────

    /**
     * @dev Restricts access to only the auction contract
     */
    modifier onlyAuction() {
        require(msg.sender == auction, "Not auction contract");
        _;
    }

    // ─────────────────────────────────────────────────────────────
    // CONSTRUCTOR
    // ─────────────────────────────────────────────────────────────

    constructor() ERC721("Franchise Position NFT", "FPN") Ownable(msg.sender) {}

    // ─────────────────────────────────────────────────────────────
    // ADMIN FUNCTIONS
    // ─────────────────────────────────────────────────────────────

    /**
     * @notice Set auction contract that is allowed to mint NFTs
     */
    function setAuction(address _auction) external onlyOwner {
        require(_auction != address(0), "Invalid address");
        auction = _auction;
        emit AuctionSet(_auction);
    }

    // ─────────────────────────────────────────────────────────────
    // MINTING LOGIC
    // ─────────────────────────────────────────────────────────────

    /**
     * @notice Mint NFT to auction winner
     * @dev Can only be called by auction contract
     */
    function mintPosition(
        address to,
        uint256 franchiseId,
        string memory name
    ) external onlyAuction returns (uint256) {
        require(to != address(0), "Invalid recipient");

        // Increment token ID
        nextTokenId++;
        uint256 tokenId = nextTokenId;

        // Mint NFT safely
        _safeMint(to, tokenId);

        // Store metadata
        positions[tokenId] = FranchisePosition({
            franchiseId: franchiseId,
            name: name,
            originalOwner: to,
            createdAt: block.timestamp
        });

        emit PositionMinted(tokenId, franchiseId, to);
        return tokenId;
    }

    // ─────────────────────────────────────────────────────────────
    // TOKEN URI (ON-CHAIN METADATA + SVG)
    // ─────────────────────────────────────────────────────────────

    /**
     * @notice Returns metadata + SVG image fully on-chain
     */
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        // Ensure token exists
        address currentOwner = _ownerOf(tokenId);
        require(currentOwner != address(0), "Token does not exist");

        FranchisePosition storage pos = positions[tokenId];
        
        string memory svg;
        {
            // Get color palette based on franchiseId
            (string memory primary, string memory secondary) = FranchiseSVG.getPalette(pos.franchiseId);

            // Generate SVG image dynamically
            svg = FranchiseSVG.generateSVG(FranchiseSVG.SVGParams({
                teamName: pos.name,
                seasonId: pos.franchiseId, // Reusing franchiseId for visuals
                tokenId: tokenId,
                owner: currentOwner,
                primaryColor: primary,
                secondaryColor: secondary
            }));
        }

        // Construct JSON metadata
        string memory json = string(abi.encodePacked(
            '{"name":"', pos.name, ' #', tokenId.toString(), '",',
            '"description":"Official Pakistan Super League Franchise NFT.",',
            '"image":"data:image/svg+xml;base64,',
            Base64.encode(bytes(svg)),
            '"}'
        ));

        // Return base64 encoded JSON
        return string(abi.encodePacked("data:application/json;base64,", Base64.encode(bytes(json))));
    }

    // ─────────────────────────────────────────────────────────────
    // VIEW FUNCTIONS
    // ─────────────────────────────────────────────────────────────

    /**
     * @notice Get metadata of a specific NFT
     */
    function getPosition(uint256 tokenId) external view returns (FranchisePosition memory) {
        require(_ownerOf(tokenId) != address(0), "Token does not exist");
        return positions[tokenId];
    }

    /**
     * @notice Returns all tokens owned by a wallet (inefficient for large supply)
     * @dev Avoid using this in contracts → only for frontend/off-chain calls
     */
    function tokensByOwner(address wallet, uint256 maxSupply)
        external view returns (uint256[] memory)
    {
        uint256 count;

        // First pass: count tokens
        for (uint256 i = 1; i <= maxSupply; i++) {
            if (_ownerOf(i) == wallet) count++;
        }

        uint256[] memory result = new uint256[](count);
        uint256 idx;

        // Second pass: collect token IDs
        for (uint256 i = 1; i <= maxSupply; i++) {
            if (_ownerOf(i) == wallet) {
                result[idx] = i;
                idx++;
            }
        }

        return result;
    }
}