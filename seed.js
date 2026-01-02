const mongoose = require('mongoose');
const { Category } = require('./models/category');
const { Product } = require('./models/product');



mongoose.connect("mongodb://localhost/foodDataBase")
    .then(() => console.log('Connected to MongoDB...'))
    .catch(err => console.error('Could not connect to MongoDB...', err));

async function seed() {
    await Category.deleteMany({});
    await Product.deleteMany({});
    console.log('Cleared existing data...');

    
    const indian = new Category({ name: 'Indian ' });
    const chinese = new Category({ name: 'Chinese ' });
    const sweets = new Category({ name: 'Sweets ' });
    const pastries = new Category({ name: 'Pastries' });

    await indian.save();
    await chinese.save();
    await sweets.save();
    await pastries.save();

    console.log('Categories created...');

    
    const indianProducts = [
        {
            productName: 'Samosa Delight',
            productPrice: 150,
            productVariety: ['Vegetable', 'Chicken', 'Paneer'],
            productDescription: 'Crispy golden triangular pastries filled with spiced potatoes and peas. A classic Indian snack that\'s perfect for any time of the day.',
            productInStock: true,
            productRating: '4.8',
            productImage:['https://d21euto1ecbi5u.cloudfront.net/enux5ghasqt83h4z1r7m4f502716'],
            category: {
                _id: indian._id,
                name: indian.name
            }
        },
        {
            productName: 'Tandoori Mix Platter',
            productPrice: 450,
            productVariety: ['Chicken Tikka', 'Paneer Tikka', 'Mixed Grill'],
            productDescription: 'Assorted tandoori delicacies marinated in yogurt and spices, grilled to perfection. Includes chicken, paneer, and vegetables.',
            productInStock: true,
            productRating: '4.9',
            productImage:['https://i0.wp.com/atithi.pt/wp-content/uploads/2024/10/mix-platter-indian-restaurant-menu.jpg?fit=800%2C800&amp;ssl=1'],
            category: {
                _id: indian._id,
                name: indian.name
            }
        },
        
        {
            productName: 'Classic Biryani',
            productPrice: 1200,
            productVariety: ['Chicken', 'Mutton', 'Vegetable'],
            productDescription: 'A fragrant and flavorful rice dish layered with spiced meat or vegetables, herbs, and saffron. A staple Indian delicacy loved across the country.',
            productInStock: true,
            productRating: '4.9',
            productImage: ['https://burmawalakitchen.com/wp-content/uploads/2024/05/Chicken-Biryani-4-768x1024.jpg'],
            category: {
                _id: indian._id,   
                name: indian.name
            }
        },
        
        {
            productName: 'Paneer Butter Masala',
            productPrice: 800,
            productVariety: ['Paneer', 'Tofu'],
            productDescription: 'Soft cubes of paneer cooked in a rich, creamy tomato-based gravy with aromatic spices. A classic North Indian dish perfect with naan or rice.',
            productInStock: true,
            productRating: '4.7',
            productImage: ['https://www.indianhealthyrecipes.com/wp-content/uploads/2023/07/paneer-butter-masala-recipe.webp'], 
            category: {
                _id: indian._id,  
                name: indian.name
            }
        }
    ];

    
    const chineseProducts = [
        {
           
            productName: 'Kung Pao Chicken',
            productPrice: 900,
            productVariety: ['Chicken', 'Tofu', 'Vegetable'],
            productDescription: 'A spicy stir-fried dish made with chicken, peanuts, vegetables, and chili peppers. A classic Szechuan favorite.',
            productInStock: true,
            productRating: '4.8',
            productImage: ['https://cafedelites.com/wp-content/uploads/2018/04/Best-Kung-Pao-Chicken-IMAGE-2.jpg'],
            category: {
                _id: chinese._id,
                name: chinese.name
            }
        },
        {
            productName: 'Sweet and Sour Pork',
            productPrice: 850,
            productVariety: ['Pork', 'Chicken', 'Vegetable'],
            productDescription: 'Tender pork pieces coated in a sweet and tangy sauce with bell peppers and pineapple chunks. A Cantonese classic.',
            productInStock: true,
            productRating: '4.7',
            productImage: ['https://www.iankewks.com/wp-content/uploads/2023/10/IMG_0299.jpg'],
            category: {
                _id: chinese._id,
                name: chinese.name
            }
        },
        {
            productName: 'Sesame Prawn Toast',
            productPrice: 280,
            productVariety: ['Classic', 'Spicy', 'Garlic'],
            productDescription: 'Crispy bread topped with seasoned prawn paste and toasted sesame seeds. A dim sum favorite.',
            productInStock: true,
            productRating: '4.7',
            productImage:['https://images.immediate.co.uk/production/volatile/sites/30/2020/08/prawn-toast_0-366e331.jpg'],
            category: {
                _id: chinese._id,
                name: chinese.name
            }
        },
        {
            productName: 'Wontons Wonder',
            productPrice: 240,
            productVariety: ['Pork', 'Chicken', 'Vegetarian'],
            productDescription: 'Delicate wontons with flavorful fillings, perfect for soup or fried as a crispy snack.',
            productInStock: true,
            productRating: '4.8',
            productImage:['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSOBp4ctgLrF21Lpso98H1Gg1ZbLPadBHkYpA&amp;s'],
            category: {
                _id: chinese._id,
                name: chinese.name
            }
        }
    ];

   
    const sweetsProducts = [
        {
            productName: 'Gulab Jamun',
            productPrice: 300,
            productVariety: ['Classic', 'Kesar', 'Rose'],
            productDescription: 'Soft, melt-in-your-mouth milk solid balls soaked in aromatic sugar syrup. A beloved Indian sweet for celebrations.',
            productInStock: true,
            productRating: '5.0',
            productImage:['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjkIO7Q_jiTXbVcpR2vSl1yRZZgW--Lr9kKw&amp;s'],
            category: {
                _id: sweets._id,
                name: sweets.name
            }
        },
        {
            productName: 'Chocolate Truffle Assortment',
            productPrice: 450,
            productVariety: ['Dark Chocolate', 'Milk Chocolate', 'White Chocolate'],
            productDescription: 'Premium handcrafted chocolate truffles with various fillings. Perfect for gifting or self-indulgence.',
            productInStock: true,
            productRating: '4.9',
            productImage:['https://www.champagnechocolates.com/cm/dpl/images/products/4/Web_Truffles_4.png'],
            category: {
                _id: sweets._id,
                name: sweets.name
            }
        },
        {
            productName: 'French Macarons',
            productPrice: 500,
            productVariety: ['Chocolate', 'Vanilla', 'Raspberry'],
            productDescription: 'Delicate meringue-based cookies sandwiched with flavored ganache or cream, crisp on the outside and soft inside.',
            productInStock: true,
            productRating: '4.8',
            productImage: ['https://www.mollyjwilk.com/wp-content/uploads/2024/01/French-Macarons-_-MollyJWilk-856x1024.jpg'],
            category: {
                _id: sweets._id,
                name: sweets.name
            }
        },
        {
            productName: 'Tiramisu',
            productPrice: 700,
            productVariety: ['Coffee', 'Mascarpone', 'Cocoa'],
            productDescription: 'A classic Italian dessert made with layers of coffee-soaked ladyfingers, mascarpone cream, and dusted with cocoa powder.',
            productInStock: true,
            productRating: '4.9',
            productImage: ['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSFZvzpw1EiKT5SVBvidwRb7Nmp3xIu3Zvw2w&amp;s'],
            category: {
                _id: sweets._id,
                name: sweets.name
            }
        }
    ];

    
    const pastriesProducts = [
        {
            productName: 'Butter Croissant',
            productPrice: 320,
            productVariety: ['Plain Butter', 'Chocolate', 'Almond'],
            productDescription: 'Flaky, buttery French pastries baked to golden perfection. Crispy on the outside, soft layers inside.',
            productInStock: true,
            productRating: '4.9',
            productImage:['https://fazerpro.fazer.com/globalassets/fb_voicroissant_60x90g_720x720_web.png'],
            category: {
                _id: pastries._id,
                name: pastries.name
            }
        },
        {
            productName: 'Danish Pastry Platter',
            productPrice: 350,
            productVariety: ['Apple', 'Cheese', 'Custard'],
            productDescription: 'Light and airy Danish pastries with fruit or cream cheese fillings. Perfect with morning coffee.',
            productInStock: true,
            productRating: '4.8',
            productImage:['https://www.gourmetgalleycatering.com/wp-content/uploads/2020/03/danish-pastry-platter.jpg'],
            category: {
                _id: pastries._id,
                name: pastries.name
            }
        },
        {
            productName: 'Chocolate Éclair',
            productPrice: 380,
            productVariety: ['Chocolate', 'Coffee', 'Vanilla'],
            productDescription: 'Choux pastry filled with rich cream and topped with glossy icing. A French patisserie classic.',
            productInStock: true,
            productRating: '4.9',
            productImage:['https://sallysbakingaddiction.com/wp-content/uploads/2018/09/eclairs-pastry-cream.jpg'],
            category: {
                _id: pastries._id,
                name: pastries.name
            }
        },
    
        {
            productName: 'Mille-Feuille',
            productPrice: 420,
            productVariety: ['Classic Vanilla', 'Strawberry', 'Pistachio'],
            productDescription: 'Delicate layers of puff pastry with cream filling. Also known as Napoleon, this elegant pastry is a showstopper.',
            productInStock: true,
            productRating: '5.0',
            productImage:['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSznwcbUtd-AnNoFBTvsLM3P9uNbLA82-sjSw&amp;s'],
            category: {
                _id: pastries._id,
                name: pastries.name
            }
        }
    ];

    
    const allProducts = [
        ...indianProducts,
        ...chineseProducts,
        ...sweetsProducts,
        ...pastriesProducts
    ];

    for (let productData of allProducts) {
        const product = new Product(productData);
        await product.save();
    }

    console.log('Products created...');
    console.log(`\nSeeding completed!`);
    console.log(`- 4 Categories created`);
    console.log(`- ${allProducts.length} Products created`);
    console.log(`  • Indian: ${indianProducts.length} items`);
    console.log(`  • Chinese: ${chineseProducts.length} items`);
    console.log(`  • Sweets: ${sweetsProducts.length} items`);
    console.log(`  • Pastries: ${pastriesProducts.length} items`);
    
    mongoose.disconnect();
}


seed()
    .catch(err => {
        console.error('Error seeding database:', err);
        mongoose.disconnect();
    });