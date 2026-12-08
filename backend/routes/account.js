const express = require('express');
const router = express.Router();
const {Account} = require('../schemas/account.schema');
const {User} = require('../schemas/users.schema');
const {authMiddleware} = require('../middleware');
const mongoose = require('mongoose');
const zod = require('zod');

const transferBody = zod.object({
    to: zod.string().trim().toLowerCase().email(), // recipient's email, stored as username
    amount: zod.number().positive().finite(),
});

router.get('/balance', authMiddleware, async (req, res) => {
    const account = await Account.findOne({
        user: req.userId  // Corrected to match the schema
    });
    if (!account) {
        return res.status(404).json({
            message: "Account not found for this user"
        });
    }
    res.json({
        balance: account.balance
    });
});

router.post('/transfer', authMiddleware, async (req, res) => {
    const validation = transferBody.safeParse(req.body);
    if (!validation.success) {
        return res.status(400).json({
            message: "Enter a valid recipient email and an amount greater than 0"
        });
    }
    const { amount, to } = validation.data;

    let recipient;
    try {
        recipient = await User.findOne({ username: to });
    } catch (error) {
        return res.status(500).json({ message: "Transfer failed" });
    }
    if (!recipient) {
        return res.status(404).json({
            message: "No PaySphere account uses that email"
        });
    }
    if (recipient._id.equals(req.userId)) {
        return res.status(400).json({
            message: "You can't transfer money to yourself"
        });
    }

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
        const account = await Account.findOne({ user: req.userId }).session(session); // Corrected

        if (!account || account.balance < amount) {
            await session.abortTransaction();
            return res.status(400).json({
                message: "Insufficient balance"
            });
        }

        const toAccount = await Account.findOne({ user: recipient._id }).session(session); // Corrected

        if (!toAccount) {
            await session.abortTransaction();
            return res.status(400).json({
                message: "Invalid Account"
            });
        }

        await Account.updateOne({ user: req.userId }, { $inc: { balance: -amount } }).session(session); // Corrected
        await Account.updateOne({ user: recipient._id }, { $inc: { balance: amount } }).session(session); // Corrected
        await session.commitTransaction();
        res.json({
            message: "Transfer Successful"
        });
    } catch (error) {
        await session.abortTransaction();
        res.status(500).json({ message: "Transfer failed" });
    } finally {
        session.endSession();
    }
});

module.exports = router;