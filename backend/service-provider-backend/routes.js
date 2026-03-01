// routes.js
import express from "express";
import privacyRouter from "./privacy.js";
import profileRouter from "./profile.js";
import faqRouter from "./faqs.js";
import loginRouter from "./auth.js"; // common login forwarding
import providersRouter from "./providers.js";

const router = express.Router();

router.use("/privacy", privacyRouter);
router.use("/profile", profileRouter);
router.use("/faq", faqRouter);
router.use("/login", loginRouter);
router.use("/providers", providersRouter);

export default router;
