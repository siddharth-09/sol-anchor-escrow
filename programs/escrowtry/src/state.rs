use anchor_lang::prelude::*;

#[account]
#[derive(InitSpace)]
pub struct Escrow{
    pub seed    : u64, //b"vault",user.key()
    pub maker   : Pubkey,//keypair of user
    pub mint_a  : Pubkey,//keypair of user want to offer with
    pub mint_b  : Pubkey,//keypair of user want to recieve
    pub receive : u64,//amount user want to recieve
    pub bump    : u8,//to make pda off the chain
}