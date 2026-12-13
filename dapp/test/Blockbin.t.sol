// SPDX-License-Identifier: Unlicense
pragma solidity ^0.8.13;

import {Test} from "forge-std/Test.sol";
import {IBlockbin} from "../contracts/IBlockbin.sol";

contract BlockbinTest is Test {
    IBlockbin blockbin;

    address admin = makeAddr("admin");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");

    bytes constant CONTENT = "oh hai";
    bytes32 constant HASH = keccak256("oh hai");

    function setUp() public {
        // Blockbin.sol is compiled with solc 0.4.15 (see foundry.toml), so it
        // is deployed from its artifact rather than imported.
        bytes memory code = vm.getCode("Blockbin.sol:Blockbin");
        address deployed;
        vm.prank(admin);
        assembly {
            deployed := create(0, add(code, 0x20), mload(code))
        }
        require(deployed != address(0), "deploy failed");
        blockbin = IBlockbin(deployed);
    }

    function _dump(address who, bytes memory data, bytes32 hash) internal returns (bool) {
        vm.prank(who);
        return blockbin.dumpCube(data, hash);
    }

    // --- Reproducible build -------------------------------------------------

    /// keccak256 of the runtime bytecode at 0x73a0adfd90400d0aa4f0d125fdb9f24c3c5b68fd
    /// on mainnet, minus the trailing 43-byte metadata hash (which depends on
    /// source file paths, not on the code).
    bytes32 constant MAINNET_RUNTIME_HASH =
        0x156b7fade94ec6e42e13770e9f82fc504311e6365cc0d0f3a5837aa10524436c;
    uint256 constant METADATA_LENGTH = 43;

    function test_BytecodeMatchesMainnet() public view {
        bytes memory code = address(blockbin).code;
        assembly {
            mstore(code, sub(mload(code), METADATA_LENGTH))
        }
        assertEq(keccak256(code), MAINNET_RUNTIME_HASH, "Blockbin.sol no longer compiles to the mainnet bytecode");
    }

    // --- Storing and reading ------------------------------------------------

    function test_DumpAndRead() public {
        assertTrue(_dump(alice, CONTENT, HASH));
        assertEq(blockbin.readCube(HASH), CONTENT);
    }

    function test_ReadMissingCubeReturnsEmpty() public view {
        assertEq(blockbin.readCube(HASH), "");
    }

    function test_RefusesToOverwriteCube() public {
        assertTrue(_dump(alice, CONTENT, HASH));
        // Returns false rather than reverting: the transaction succeeds (and
        // costs gas) but nothing is written.
        assertFalse(_dump(bob, "oh hai there", HASH));
        assertEq(blockbin.readCube(HASH), CONTENT);
    }

    /// The contract does not check that `hash` matches `data`: whoever stores
    /// first under a hash owns it. Clients must verify keccak256(data) == hash
    /// when displaying a cube.
    function test_HashIsNotVerifiedAgainstContent() public {
        assertTrue(_dump(bob, "not oh hai", HASH));
        assertFalse(_dump(alice, CONTENT, HASH));
        assertEq(blockbin.readCube(HASH), "not oh hai");
    }

    function testFuzz_DumpAndRead(bytes calldata data, bytes32 hash) public {
        assertTrue(_dump(alice, data, hash));
        assertEq(blockbin.readCube(hash), data);
    }

    // --- Owner operations ---------------------------------------------------

    function test_OwnerCanEmptyAndCubeCanBeReused() public {
        _dump(alice, CONTENT, HASH);

        vm.prank(alice);
        assertTrue(blockbin.empty(HASH));
        assertEq(blockbin.readCube(HASH), "");

        // Once emptied, the hash is free to be claimed again (by anyone).
        assertTrue(_dump(bob, "new content", HASH));
        assertEq(blockbin.readCube(HASH), "new content");
    }

    function test_NonOwnerCannotEmpty() public {
        _dump(alice, CONTENT, HASH);
        vm.prank(bob);
        vm.expectRevert();
        blockbin.empty(HASH);
        assertEq(blockbin.readCube(HASH), CONTENT);
    }

    function test_OwnerCanSoftDeleteAndUndelete() public {
        _dump(alice, CONTENT, HASH);

        vm.prank(alice);
        assertTrue(blockbin.softDelete(HASH));
        assertEq(blockbin.readCube(HASH), "");

        // Soft-deleted cubes still hold their hash.
        assertFalse(_dump(bob, "other", HASH));

        vm.prank(alice);
        assertTrue(blockbin.softUndelete(HASH));
        assertEq(blockbin.readCube(HASH), CONTENT);
    }

    function test_NonOwnerCannotSoftDeleteOrUndelete() public {
        _dump(alice, CONTENT, HASH);

        vm.startPrank(bob);
        vm.expectRevert();
        blockbin.softDelete(HASH);
        vm.expectRevert();
        blockbin.softUndelete(HASH);
        vm.stopPrank();
    }

    // --- Admin operations ---------------------------------------------------

    function test_AdminIsDeployer() public view {
        // BlockbinAdmin is the (private) first storage slot.
        assertEq(address(uint160(uint256(vm.load(address(blockbin), 0)))), admin);
    }

    function test_AdminCanForceEmpty() public {
        _dump(alice, CONTENT, HASH);
        vm.prank(admin);
        assertTrue(blockbin.forceEmpty(HASH));
        assertEq(blockbin.readCube(HASH), "");
    }

    function test_NonAdminCannotForceEmpty() public {
        _dump(alice, CONTENT, HASH);
        vm.prank(alice);
        vm.expectRevert();
        blockbin.forceEmpty(HASH);
        assertEq(blockbin.readCube(HASH), CONTENT);
    }
}
