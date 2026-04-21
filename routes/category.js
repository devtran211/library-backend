const express = require('express');
const router = express.Router();
const Category = require('../models/Category'); 

// CREATE Category
router.post('/create', async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name) {
            return res.status(400).json({
                message: 'Name is required'
            });
        }

        // check duplicate name
        const exist = await Category.findOne({ name });
        if (exist) {
            return res.status(400).json({
                message: 'Category name already exists'
            });
        }

        const newCategory = new Category({
            name,
            description
        });

        await newCategory.save();

        res.status(201).json({
            message: 'Create category success',
            data: newCategory
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});


// GET ALL Categories
router.get('/', async (req, res) => {
    try {
        const categories = await Category.find();

        res.status(200).json({
            message: 'Get all categories success',
            data: categories
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// GET Category by ID
router.get('/:id', async (req, res) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        res.status(200).json({
            message: 'Get category success',
            data: category
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// UPDATE Category
router.put('/edit/:id', async (req, res) => {
    try {
        const { name, description } = req.body;

        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        // check duplicate name (exclude itself)
        if (name) {
            const exist = await Category.findOne({
                name,
                _id: { $ne: req.params.id }
            });

            if (exist) {
                return res.status(400).json({
                    message: 'Category name already exists'
                });
            }
        }

        category.name = name || category.name;
        category.description = description || category.description;

        await category.save();

        res.status(200).json({
            message: 'Update category success',
            data: category
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// DELETE Category
router.delete('/delete/:id', async (req, res) => {
    try {
        const category = await Category.findByIdAndDelete(req.params.id);

        if (!category) {
            return res.status(404).json({
                message: 'Category not found'
            });
        }

        res.status(200).json({
            message: 'Delete category success'
        });

    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;