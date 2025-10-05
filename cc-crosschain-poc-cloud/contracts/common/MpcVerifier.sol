
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

/**
 * @title MpcVerifier
 * @notice Simulates an MPC/TSS aggregator by trusting a single signer address.
 *         In production, you'd verify a threshold signature (BLS/TSS/etc.).
 */
contract MpcVerifier is Ownable {
    using ECDSA for bytes32;

    address public trustedSigner;
    mapping(bytes32 => bool) public authorized; // messageId => authorized?

    event TrustedSignerUpdated(address signer);
    event Authorized(bytes32 indexed messageId, bytes signature);

    constructor(address signer) Ownable(msg.sender) {
        trustedSigner = signer;
        emit TrustedSignerUpdated(signer);
    }

    function setTrustedSigner(address signer) external onlyOwner {
        trustedSigner = signer;
        emit TrustedSignerUpdated(signer);
    }

    function isAuthorized(bytes32 messageId) external view returns (bool) {
        return authorized[messageId];
    }

    function authorize(bytes32 messageId, bytes calldata signature) external {
        require(!authorized[messageId], "already authorized");
        require(trustedSigner != address(0), "no signer");

        bytes32 ethHash = keccak256(abi.encodePacked("\x19Ethereum Signed Message:\n32", messageId));
        address rec = ECDSA.recover(ethHash, signature);
        require(rec == trustedSigner, "bad signature");

        authorized[messageId] = true;
        emit Authorized(messageId, signature);
    }
}
