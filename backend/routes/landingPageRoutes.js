
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
  getLandingPage,
  saveLandingPage,
  previewLandingPage,
  uploadLandingPageImage,
} = require("../controllers/landingPageController");

const uploadSingleImage = (req, res, next) => {
  upload.single("image")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    next();
  });
};

router.use(protect);

router.get("/:id", getLandingPage);
router.put("/:id", saveLandingPage);
router.get("/:id/preview", previewLandingPage);
router.post(
  "/:id/upload",
  uploadSingleImage,
  uploadLandingPageImage
);

module.exports = router;
