
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

interface IAuthorizer {
    function isAuthorized(bytes32 msgId) external view returns (bool);
}

/**
 * @title BridgeToken (Chain B)
 * @notice Mintable/burnable token whose mint requires an authorization msgId.
 *         Burning emits a cross-chain messageId for unlocking on Chain A.
 */
contract BridgeToken is ERC20, Ownable {
    IAuthorizer public authorizer;
    event Burned(address indexed from, uint256 amount, bytes32 messageId);
    event Minted(address indexed to, uint256 amount, bytes32 messageId);

    constructor(string memory name_, string memory symbol_, address authorizer_)
        ERC20(name_, symbol_)
        Ownable(msg.sender)
    {
        authorizer = IAuthorizer(authorizer_);
    }

    function setAuthorizer(address a) external onlyOwner {
        authorizer = IAuthorizer(a);
    }

    // user burns to trigger unlock on Chain A
    function burnForUnlock(uint256 amount, bytes32 messageId) external {
        _burn(msg.sender, amount);
        emit Burned(msg.sender, amount, messageId);
    }

    // mint requires a valid authorization for messageId (derived from lock on A)
    function mintWithAuth(address to, uint256 amount, bytes32 messageId) external {
        require(authorizer.isAuthorized(messageId), "not authorized");
        _mint(to, amount);
        emit Minted(to, amount, messageId);
    }
}
