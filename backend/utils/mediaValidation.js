const isHttpUrl = (value) => {
  if (typeof value !== "string" || value.length > 500) return false;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
};

// Returns an error message, or null when images / promoVideo are fine (both optional).
const validateMedia = ({ images, promoVideo }) => {
  if (images !== undefined) {
    if (!Array.isArray(images) || images.length > 8) return "Images must be a list of at most 8 URLs.";
    if (images.some((url) => !isHttpUrl(url))) return "Each image must be a valid http(s) URL.";
  }
  if (promoVideo !== undefined && promoVideo !== "" && !isHttpUrl(promoVideo)) {
    return "Promo video must be a valid http(s) URL.";
  }
  return null;
};

module.exports = { validateMedia, isHttpUrl };
