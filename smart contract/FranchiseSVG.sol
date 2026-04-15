    // SPDX-License-Identifier: MIT
    pragma solidity ^0.8.20;

    import "@openzeppelin/contracts/utils/Strings.sol";

    library FranchiseSVG {
        using Strings for uint256;

        struct SVGParams {
            string teamName;
            uint256 seasonId;
            uint256 tokenId;
            address owner;
            string primaryColor;
            string secondaryColor;
        }

        function generateSVG(SVGParams memory p) internal pure returns (string memory) {
            string memory part1;
            string memory part2;

            {
                part1 = string(
                    abi.encodePacked(
                        _defs(p),
                        _background(),
                        _borderGlow(p),
                        _shield(p)
                    )
                );
            }

            {
                part2 = string(
                    abi.encodePacked(
                        _borderText(p),
                        _teamName(p),
                        _holoStripe(p),
                        _stats(p),
                        _bottomBar(p),
                        _rarityDot(p.tokenId, p.owner),
                        "</svg>"
                    )
                );
            }

            return string(abi.encodePacked(part1, part2));
        }

        function getPalette(uint256 franchiseId) internal pure returns (string memory primary, string memory secondary) {
            uint256 idx = franchiseId % 8;
            if      (idx == 0) return ("00C6A2", "005A47");
            else if (idx == 1) return ("E63462", "6B0F1A");
            else if (idx == 2) return ("4361EE", "0D1B6E");
            else if (idx == 3) return ("FF9F1C", "7A4400");
            else if (idx == 4) return ("9B5DE5", "3A0068");
            else if (idx == 5) return ("00B4D8", "004A5E");
            else if (idx == 6) return ("F72585", "5A0030");
            else               return ("80B918", "2A3D00");
        }

        function _defs(SVGParams memory p) private pure returns (string memory) {
            return string(
                abi.encodePacked(
                    '<svg width="290" height="500" viewBox="0 0 290 500" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">',
                    "<defs>",
                    '<radialGradient id="rg" cx="50%" cy="40%" r="65%">',
                    '<stop offset="0%" stop-color="#', p.primaryColor, '" stop-opacity="0.55"/>',
                    '<stop offset="100%" stop-color="#', p.secondaryColor, '" stop-opacity="0"/>',
                    "</radialGradient>",
                    '<linearGradient id="hl" x1="0" y1="0" x2="1" y2="1">',
                    '<stop offset="0%" stop-color="#fff" stop-opacity="0"/>',
                    '<stop offset="40%" stop-color="#', p.primaryColor, '" stop-opacity="0.25"/>',
                    '<stop offset="50%" stop-color="#fff" stop-opacity="0.3"/>',
                    '<stop offset="100%" stop-color="#fff" stop-opacity="0"/>',
                    "</linearGradient>",
                    '<clipPath id="cc"><rect width="290" height="500" rx="24" ry="24"/></clipPath>',
                    '<filter id="gf" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceGraphic" stdDeviation="4" result="bl"/><feComposite in="SourceGraphic" in2="bl" operator="over"/></filter>',
                    "</defs>"
                )
            );
        }

        function _background() private pure returns (string memory) {
            return string(
                abi.encodePacked(
                    '<g clip-path="url(#cc)">',
                    '<rect width="290" height="500" fill="#0a0a0f"/>',
                    '<rect width="290" height="500" fill="url(#rg)"/>',
                    "</g>"
                )
            );
        }

        function _borderGlow(SVGParams memory p) private pure returns (string memory) {
            return string(
                abi.encodePacked(
                    '<rect x="2" y="2" width="286" height="496" rx="23" ry="23" fill="none" stroke="#', p.primaryColor, '" stroke-width="2" stroke-opacity="0.5" filter="url(#gf)">',
                    '<animate attributeName="stroke-opacity" values="0.3;0.8;0.3" dur="3s" repeatCount="indefinite"/></rect>'
                )
            );
        }

        function _shield(SVGParams memory p) private pure returns (string memory) {
            return string(
                abi.encodePacked(
                    '<path d="M24 32 L145 20 L266 32 L266 80 Q145 110 24 80 Z" fill="#', p.secondaryColor, '" fill-opacity="0.4"/>',
                    '<path id="arc" d="M40 70 Q145 25 250 70" fill="none"/>',
                    '<text font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#fff" letter-spacing="1">',
                    '<textPath xlink:href="#arc" startOffset="50%" text-anchor="middle">PAKISTAN SUPER LEAGUE</textPath></text>'
                )
            );
        }

        function _borderText(SVGParams memory p) private pure returns (string memory) {
            // We use the Team Name as the repeating border text now
            string memory lbl = string(abi.encodePacked(p.teamName));
            return string(
                abi.encodePacked(
                    '<path id="bp" d="M30 15 H260 A15 15 0 0 1 275 30 V470 A15 15 0 0 1 260 485 H30 A15 15 0 0 1 15 470 V30 A15 15 0 0 1 30 15 z" fill="none"/>',
                    '<text font-family="monospace" font-size="12" font-weight="bold" fill="#fff" fill-opacity="0.7">',
                    '<textPath xlink:href="#bp" startOffset="0%">', lbl,
                    '<animate attributeName="startOffset" from="0%" to="100%" dur="15s" repeatCount="indefinite"/>',
                    "</textPath></text>"
                )
            );
        }

        function _teamName(SVGParams memory p) private pure returns (string memory) {
            return string(
                abi.encodePacked(
                    '<text x="145" y="160" font-family="Arial, sans-serif" font-size="26" font-weight="bold" fill="#fff" text-anchor="middle">',
                    p.teamName,
                    "</text>"
                )
            );
        }

        function _holoStripe(SVGParams memory p) private pure returns (string memory) {
            return string(
                abi.encodePacked(
                    '<rect x="-290" y="200" width="870" height="60" fill="url(#hl)" transform="rotate(-5, 145, 250)">',
                    '<animateTransform attributeName="transform" type="translate" from="-290 0" to="290 0" dur="5s" repeatCount="indefinite" additive="sum"/>',
                    "</rect>"
                )
            );
        }

        function _stats(SVGParams memory p) private pure returns (string memory) {
            return string(
                abi.encodePacked(
                    _chip(24, 320, "TOKEN ID", string(abi.encodePacked("#", p.tokenId.toString())), p.primaryColor),
                    _chip(24, 400, "OWNER", _addrShort(p.owner), p.primaryColor)
                )
            );
        }

        function _chip(uint256 x, uint256 y, string memory label, string memory val, string memory color) private pure returns (string memory) {
            return string(
                abi.encodePacked(
                    '<rect x="', x.toString(), '" y="', y.toString(), '" width="242" height="30" rx="8" fill="#fff" fill-opacity="0.08" stroke="#', color, '" stroke-width="1"/>',
                    '<text x="', (x + 10).toString(), '" y="', (y + 20).toString(), '" font-family="monospace" font-size="10" fill="#', color, '">', label, "</text>",
                    '<text x="', (x + 232).toString(), '" y="', (y + 20).toString(), '" font-family="monospace" font-size="12" font-weight="bold" fill="#fff" text-anchor="end">', val, "</text>"
                )
            );
        }

        function _bottomBar(SVGParams memory p) private pure returns (string memory) {
            return string(
                abi.encodePacked(
                    '<text x="145" y="470" font-family="monospace" font-size="10" fill="#', p.primaryColor, '" text-anchor="middle" letter-spacing="2"> NFT</text>'
                )
            );
        }

        function _rarityDot(uint256 tokenId, address ownerAddr) private pure returns (string memory) {
            bytes32 h = keccak256(abi.encodePacked(tokenId, ownerAddr));
            if (uint256(h) % 10 > 7) { // 20% rarity for simplicity in this version
                return '<circle cx="260" cy="30" r="6" fill="#FFD700"><animate attributeName="opacity" values="1;0.2;1" dur="2s" repeatCount="indefinite"/></circle>';
            }
            return "";
        }

        function _addrShort(address a) private pure returns (string memory) {
            string memory s = Strings.toHexString(uint160(a), 20);
            return string(abi.encodePacked(
                _substring(s, 0, 6),
                "...",
                _substring(s, 38, 42)
            ));
        }

        function _substring(string memory str, uint256 startIndex, uint256 endIndex) private pure returns (string memory) {
            bytes memory strBytes = bytes(str);
            bytes memory result = new bytes(endIndex - startIndex);
            for (uint256 i = startIndex; i < endIndex; i++) {
                result[i - startIndex] = strBytes[i];
            }
            return string(result);
        }
    }