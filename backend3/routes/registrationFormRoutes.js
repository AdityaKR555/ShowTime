
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
  getRegistrationForm,
  saveRegistrationForm,
} = require("../controllers/registrationFormController");

router.use(protect);

router.get("/:id/fields", getRegistrationForm);
router.put("/:id/fields", saveRegistrationForm);

module.exports = router;
