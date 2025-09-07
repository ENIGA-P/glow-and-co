const express = require('express');
const Review = require('../models/Review');
const router = express.Router();


// Get reviews for a product
router.get('/:productId', async (req, res) => {
  try {
    const reviews = await Review.find({ productId: req.params.productId }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Add a review
router.post('/', async (req, res) => {
  try {
    const { productId, reviewer, rating, comment } = req.body;
    if (!productId || !reviewer || !rating || !comment) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    const parsedRating = Number(rating);
    if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({ error: 'Rating must be a number between 1 and 5' });
    }
    const review = new Review({ productId, reviewer, rating: parsedRating, comment });
    await review.save();
    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add review' });
  }
});

// Edit a review
router.put('/:id', async (req, res) => {
  try {
    const { reviewer, rating, comment } = req.body;
    const parsedRating = Number(rating);
    if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({ error: 'Rating must be a number between 1 and 5' });
    }
    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { reviewer, rating: parsedRating, comment },
      { new: true }
    );
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }
    res.json(review);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update review' });
  }
});

module.exports = router;
