use anchor_lang::prelude::*;
pub mod context;
use context::*;

pub mod state;
pub use state::*;

declare_id!("57ddFdCxfswKQ2369YXqkvGsBmsBCZXiYwrthW57piHB");

#[program]
pub mod escrowtry {
use super::*;

    pub fn make(ctx: Context<Make>,seed:u64,deposit:u64,receive:u64) -> Result<()> {
        ctx.accounts.deposit(deposit)?;
        ctx.accounts.save_escrow(seed, receive, &ctx.bumps)
    }
    pub fn take(ctx: Context<Take>)->Result<()>{
        ctx.accounts.deposit()?;
        ctx.accounts.withdrawal_and_close_vault()
    }
    pub fn refund(ctx : Context<Refund>)->Result<()>{
        ctx.accounts.refund_and_close_vault()
    }
}

#[derive(Accounts)]
pub struct Initialize {}
