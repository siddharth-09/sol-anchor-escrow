import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { Escrowtry } from "../target/types/escrowtry";
import {
  createMint,
  getAssociatedTokenAddress,
  createAssociatedTokenAccount,
  mintTo,
  getAccount,
  TOKEN_PROGRAM_ID,
  ASSOCIATED_TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import {assert, expect} from "chai";

describe("escrow", () => {
  // Configure the client to use the local cluster.
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider)
  const payer = provider.wallet.payer as anchor.web3.Keypair;

  const program = anchor.workspace.escrowtry as Program<Escrowtry>;
  const alice = anchor.web3.Keypair.generate();
  const bob = anchor.web3.Keypair.generate();
  const john = anchor.web3.Keypair.generate();

  let mintA: anchor.web3.PublicKey;
  let mintB: anchor.web3.PublicKey;
  let aliceAtaA: anchor.web3.PublicKey;


  const getEscrowPda = (maker : anchor.web3.PublicKey)=>{
    return anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("escrow"), maker.toBuffer()],
      program.programId
    );
  }

  async function airdrop(connection: any, address: any, amount = 2 * anchor.web3.LAMPORTS_PER_SOL) {
  await connection.confirmTransaction(await connection.requestAirdrop(address, amount), "confirmed");
  }

  const [aliceEscrowPda] = getEscrowPda(alice.publicKey);
  const [bobEscrowPda] = getEscrowPda(bob.publicKey);

  before(async () => {
    await airdrop(provider.connection,alice.publicKey);
    await airdrop(provider.connection,bob.publicKey);
    await airdrop(provider.connection,john.publicKey);

    mintA = await createMint(
      provider.connection,
      payer,
      payer.publicKey,
      null,
      6
    );

    mintB = await createMint(
      provider.connection,
      payer,
      payer.publicKey,
      null,
      6
    );

    aliceAtaA = await createAssociatedTokenAccount(
      provider.connection,
      payer,
      mintA,
      alice.publicKey
    );

    await mintTo(
      provider.connection,
      payer,
      mintA,
      aliceAtaA,
      payer,
      1_000_000
    );
  });

it("1)(Make) Alice Escrow Initalized",async()=>{
    // Add your test here.
    const depositAmount = new anchor.BN(1_000_000);
    const receiveAmount = new anchor.BN(500_000);

    const vaultAta = await getAssociatedTokenAddress(
      mintA,
      aliceEscrowPda,
      true
    );
    

    const tx = await program.methods.make(
      new anchor.BN(1),
      depositAmount,
      receiveAmount
    ).accountsStrict({
      maker: alice.publicKey,
      mintA: mintA,
      mintB: mintB,
      makerAtaA : aliceAtaA,
      escrow: aliceEscrowPda,
      vault: vaultAta,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: anchor.web3.SystemProgram.programId,
    })
    .signers([alice])
    .rpc()
    console.log("Your transaction signature", tx);

    const escrowAccount = await program.account.escrow.fetch(aliceEscrowPda);

    expect(escrowAccount.maker.toString()).to.equal(
      alice.publicKey.toString()
    );

    const vaultAccount = await getAccount(provider.connection, vaultAta);
    expect(Number(vaultAccount.amount)).to.equal(1_000_000);


});

it("2)(Take) Bob Accepts Offer",async()=>{
    const bobAtaB = await createAssociatedTokenAccount(
      provider.connection,
      payer,
      mintB,
      bob.publicKey
    );
    await mintTo(
      provider.connection,
      payer,
      mintB,
      bobAtaB,
      payer,
      500_000
    )
    const vaultAta = await getAssociatedTokenAddress(
      mintA,
      aliceEscrowPda,
      true
    );
    const bobAtaA = await getAssociatedTokenAddress(
      mintA,
      bob.publicKey
    );
    const aliceAtaB = await getAssociatedTokenAddress(
      mintB,
      alice.publicKey
    );

    const tx = await program.methods.take().accountsStrict({
      taker : bob.publicKey,
      maker : alice.publicKey,
      mintA : mintA,
      mintB : mintB,
      takerAtaA : bobAtaA,
      takerAtaB : bobAtaB,
      makerAtaB : aliceAtaB,
      escrow : aliceEscrowPda,
      vault : vaultAta,
      associatedTokenProgram : ASSOCIATED_TOKEN_PROGRAM_ID,
      tokenProgram : TOKEN_PROGRAM_ID,
      systemProgram : anchor.web3.SystemProgram.programId,
    }).signers([bob]).rpc()

    console.log("Your transaction signature", tx);

    const bobAccountA = await getAccount(provider.connection, bobAtaA);
    expect(Number(bobAccountA.amount)).to.equal(1_000_000);

    const aliceAccountB = await getAccount(provider.connection, aliceAtaB);
    expect(Number(aliceAccountB.amount)).to.equal(500_000);

})

it("3)(Take) Fails if John has insufficient mintB balance",async() => {
  //new alice escrow servive for john
  await mintTo(
    provider.connection,
    payer,
    mintA,
    aliceAtaA,
    payer,
    1_000_000
  );
  const seed = new anchor.BN(2);
  const depositAmount = new anchor.BN(1_000_000);
  const receiveAmount = new anchor.BN(500_000);

  const [newEscrowPda] = anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("escrow"), alice.publicKey.toBuffer()],
    program.programId
  );

  const vaultAta = await getAssociatedTokenAddress(
    mintA,
    newEscrowPda,
    true
  );

  await program.methods.make(seed, depositAmount, receiveAmount)
    .accountsStrict({
      maker: alice.publicKey,
      mintA,
      mintB,
      makerAtaA: aliceAtaA,
      escrow: newEscrowPda,
      vault: vaultAta,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: anchor.web3.SystemProgram.programId,
    })
    .signers([alice])
    .rpc();

  // John ata B and A token process
  const johnAtaB = await createAssociatedTokenAccount(
    provider.connection,
    payer,
    mintB,
    john.publicKey
  );

  await mintTo(
    provider.connection,
    payer,
    mintB,
    johnAtaB,
    payer,
    100_000
  );

  const johnAtaA = await getAssociatedTokenAddress(
    mintA,
    john.publicKey
  );

  const aliceAtaB = await getAssociatedTokenAddress(
    mintB,
    alice.publicKey
  );

  let flag = "This should fail";
  try {
    await program.methods.take().accountsStrict({
      taker: john.publicKey,
      maker: alice.publicKey,
      mintA,
      mintB,
      takerAtaA: johnAtaA,
      takerAtaB: johnAtaB,
      makerAtaB: aliceAtaB,
      escrow: newEscrowPda,
      vault: vaultAta,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: anchor.web3.SystemProgram.programId,
  }).signers([john]).rpc();
  assert.fail("Transaction should have failed due to insufficient funds");
  } catch (error: any) {
    flag = "Failed";
    const errorMsg = error.toString();
    assert.isTrue(
      errorMsg.includes("custom program error: 0x1") || 
      errorMsg.includes("insufficient funds"),
      "Should fail due to insufficient funds"
    );
    }
    assert.strictEqual(
      flag,
      "Failed",
      "Transaction should fail due to insufficient balance"
    );
});

it("4)(Refund) No one Accepts Bob's Escrows",async()=>{

  const bobAtaA = await getAssociatedTokenAddress(
    mintA,
    bob.publicKey
  );
  try {
    await getAccount(provider.connection, bobAtaA);
  } catch {
    await createAssociatedTokenAccount(
      provider.connection,
      payer,
      mintA,
      bob.publicKey
    );
  }

  await mintTo(
    provider.connection,
    payer,
    mintA,
    bobAtaA,
    payer,
    1_000_000
  );
  const seed = new anchor.BN(1);
  const depositAmount = new anchor.BN(1_000_000);
  const receiveAmount = new anchor.BN(500_000);

  const [bobEscrowPda] = anchor.web3.PublicKey.findProgramAddressSync(
    [Buffer.from("escrow"), bob.publicKey.toBuffer()],
    program.programId
  );

  const vaultAta = await getAssociatedTokenAddress(
    mintA,
    bobEscrowPda,
    true
  );

  await program.methods.make(seed, depositAmount, receiveAmount)
    .accountsStrict({
      maker: bob.publicKey,
      mintA,
      mintB,
      makerAtaA: bobAtaA,
      escrow: bobEscrowPda,
      vault: vaultAta,
      associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
      tokenProgram: TOKEN_PROGRAM_ID,
      systemProgram: anchor.web3.SystemProgram.programId,
    })
    .signers([bob])
    .rpc();

    const tx = await program.methods.refund().accountsStrict({
      maker : bob.publicKey,
      mintA : mintA,
      makerAtaA : bobAtaA,
      escrow : bobEscrowPda,
      vault : vaultAta,
      associatedTokenProgram : ASSOCIATED_TOKEN_PROGRAM_ID,
      tokenProgram : TOKEN_PROGRAM_ID,
      systemProgram : anchor.web3.SystemProgram.programId,
    }).signers([bob]).rpc()
    console.log("Your transaction signature", tx);
})
});

