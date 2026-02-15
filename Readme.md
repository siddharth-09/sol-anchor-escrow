# Escrow Program

A simple escrow smart contract built with Anchor framework on Solana.

## Overview

This program implements a basic escrow mechanism that allows users to:

* **Make** an escrow: Deposit tokens and specify what you want to receive
* **Take** an escrow: Accept the offer by depositing the requested tokens
* **Refund** an escrow: Cancel and retrieve your deposited tokens

## Program ID

```
57ddFdCxfswKQ2369YXqkvGsBmsBCZXiYwrthW57piHB
```

## Instructions

### `make`

Creates a new escrow account and deposits tokens.

### `take`

Accepts an existing escrow offer by depositing the requested tokens and receiving the escrowed tokens.

### `refund`

Cancels the escrow and returns the deposited tokens to the maker.

## Structure

```
.
├── lib.rs          # Main program entry point
├── context/        # Transaction contexts
└── state/          # Program state definitions
```

## Testing

<!-- Add your test results image here -->

![Test Results](/pic/image.png)

## Build & Deploy

```bash
# Build the program
anchor build

# Run tests
anchor test

# Deploy to devnet
anchor deploy --provider.cluster devnet
```
