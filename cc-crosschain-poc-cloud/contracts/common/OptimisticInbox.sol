
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title OptimisticInbox
 * @notice Anyone can post a messageId. If not challenged within CHALLENGE_WINDOW,
 *         it becomes authorized. A very simplified optimistic bridge primitive.
 */
contract OptimisticInbox is Ownable {
    uint256 public immutable CHALLENGE_WINDOW;
    mapping(bytes32 => uint256) public postedAt; // 0 means not posted
    mapping(bytes32 => bool)    public challenged;
    mapping(bytes32 => bool)    public authorized;

    event Posted(bytes32 indexed messageId, uint256 timestamp);
    event Challenged(bytes32 indexed messageId, address challenger);
    event Authorized(bytes32 indexed messageId);

    constructor(uint256 windowSeconds) Ownable(msg.sender) {
        require(windowSeconds > 0, "window=0");
        CHALLENGE_WINDOW = windowSeconds;
    }

    function post(bytes32 messageId) external {
        require(postedAt[messageId] == 0, "already posted");
        postedAt[messageId] = block.timestamp;
        emit Posted(messageId, block.timestamp);
    }

    function challenge(bytes32 messageId) external {
        require(postedAt[messageId] != 0, "not posted");
        require(!authorized[messageId], "already authorized");
        challenged[messageId] = true;
        emit Challenged(messageId, msg.sender);
    }

    function finalize(bytes32 messageId) external {
        require(!authorized[messageId], "already auth");
        uint256 t = postedAt[messageId];
        require(t != 0, "not posted");
        require(!challenged[messageId], "challenged");
        require(block.timestamp >= t + CHALLENGE_WINDOW, "too early");
        authorized[messageId] = true;
        emit Authorized(messageId);
    }

    function isAuthorized(bytes32 messageId) external view returns (bool) {
        return authorized[messageId];
    }
}
