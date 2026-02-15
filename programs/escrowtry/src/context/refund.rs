
use anchor_lang::prelude::*;

use anchor_spl::{
    associated_token::AssociatedToken, token_interface :: {
        CloseAccount, Mint, TokenAccount, TokenInterface, TransferChecked, close_account, transfer_checked
    }
};

use crate::Escrow;

#[derive(Accounts)]
pub struct Refund<'info>{
    #[account(mut)]
    maker : Signer<'info>,
    mint_a : InterfaceAccount<'info,Mint>,
    #[account(
        mut,
        associated_token::mint = mint_a,
        associated_token::authority = maker,
        associated_token::token_program = token_program
    )]
    maker_ata_a : InterfaceAccount<'info,TokenAccount>,
    #[account(
        mut,
        close = maker,
        has_one = mint_a,
        seeds = [b"escrow",maker.key().as_ref()],
        bump = escrow.bump
    )]
    escrow : Account<'info,Escrow>,
    #[account(
        mut,
        associated_token::mint = mint_a,
        associated_token::authority = escrow,
        associated_token::token_program = token_program
    )]
    vault : InterfaceAccount<'info,TokenAccount>,
    associated_token_program : Program<'info,AssociatedToken>,
    token_program : Interface<'info,TokenInterface>,
    system_program : Program<'info,System>
}

impl <'info>Refund<'info> {
    pub fn refund_and_close_vault(&mut self)->Result<()>{
        let maker_key = self.maker.key();
        let signer_seeds: [&[&[u8]]; 1] = [&[
            b"escrow",
            maker_key.as_ref(),
            &[self.escrow.bump]
        ]];

        let xfer_account = TransferChecked{
            from : self.vault.to_account_info(),
            to : self.maker_ata_a.to_account_info(),
            mint : self.mint_a.to_account_info(),
            authority : self.escrow.to_account_info()
        };

        let cpi = CpiContext::new_with_signer(
            self.token_program.to_account_info(), 
            xfer_account, 
            &signer_seeds
        );

        transfer_checked(cpi, self.vault.amount, self.mint_a.decimals)?;

        let close_accounts = CloseAccount{
            account : self.vault.to_account_info(),
            destination : self.maker.to_account_info(),
            authority : self.escrow.to_account_info()
        };
        let ctx = CpiContext::new_with_signer(
            self.token_program.to_account_info(), 
            close_accounts, 
            &signer_seeds
        );
        close_account(ctx)
    }
}
