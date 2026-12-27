const express = require("express");
const router = express.Router();

const { generateDemoData } = require("../controllers/demoDataController");

router.post("/generate", generateDemoData);

module.exports = router;
