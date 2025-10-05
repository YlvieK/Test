
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

interface IAuthorizer {
    function isAuthorized(bytes32 msgId) external view returns (bool);
}

/**
 * @title Lockbox (Chain A)
 * @notice Locks tokens and emits a messageId for minting on Chain B.
 *         Unlock requires a valid authorization for the corresponding burn on B.
 */
contract Lockbox is Ownable {
    IERC20 public immutable token;
    IAuthorizer public authorizer;
    bool public paused;

    event Locked(address indexed from, address indexed recipientOnB, uint256 amount, bytes32 messageId);
    event Unlocked(address indexed to, uint256 amount, bytes32 messageId);
    event Paused(bool on);

    modifier whenNotPaused() { require(!paused, "paused"); _; }

    constructor(address token_, address authorizer_) Ownable(msg.sender) {
        token = IERC20(token_);
        authorizer = IAuthorizer(authorizer_);
    }

    function setAuthorizer(address a) external onlyOwner {
        authorizer = IAuthorizer(a);
    }

    function setPaused(bool on) external onlyOwner {
        paused = on;
        emit Paused(on);
    }

    // user locks tokens on A to mint on B; messageId is deterministic by caller
    function lock(address recipientOnB, uint256 amount, bytes32 messageId) external whenNotPaused {
        require(amount > 0, "amount=0");
        // Pull funds
        require(token.transferFrom(msg.sender, address(this), amount), "transferFrom failed");
        emit Locked(msg.sender, recipientOnB, amount, messageId);
    }

    // unlock on A after burn on B is authorized
    function unlock(address to, uint256 amount, bytes32 messageId) external whenNotPaused {
        require(authorizer.isAuthorized(messageId), "not authorized");
        require(token.balanceOf(address(this)) >= amount, "insufficient vault");
        require(token.transfer(to, amount), "transfer failed");
        emit Unlocked(to, amount, messageId);
    }
}
