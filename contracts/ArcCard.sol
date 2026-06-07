// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
contract ArcCard {
    struct Card { address creator; uint256 amount; bytes32 codeHash; string design; bool redeemed; address redeemer; uint256 createdAt; }
    Card[] public cards;
    mapping(address => uint256[]) public created;
    uint256 public totalRedeemed;
    event CardCreated(uint256 indexed id, address creator, uint256 amount, string design);
    event CardRedeemed(uint256 indexed id, address redeemer, uint256 amount);
    function create(bytes32 codeHash, string calldata design) external payable {
        require(msg.value > 0, "Amount required");
        uint256 id = cards.length;
        cards.push(Card(msg.sender, msg.value, codeHash, design, false, address(0), block.timestamp));
        created[msg.sender].push(id);
        emit CardCreated(id, msg.sender, msg.value, design);
    }
    function redeem(uint256 id, string calldata code) external {
        Card storage c = cards[id];
        require(!c.redeemed, "Already redeemed");
        require(keccak256(abi.encodePacked(code)) == c.codeHash, "Wrong code");
        c.redeemed = true; c.redeemer = msg.sender; totalRedeemed++;
        (bool ok,) = payable(msg.sender).call{value: c.amount}(""); require(ok,"fail");
        emit CardRedeemed(id, msg.sender, c.amount);
    }
    function getCard(uint256 id) external view returns (Card memory) { return cards[id]; }
    function getCreated(address u) external view returns (uint256[] memory) { return created[u]; }
    function totalCards() external view returns (uint256) { return cards.length; }
}