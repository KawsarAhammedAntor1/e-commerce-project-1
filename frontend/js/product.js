document.addEventListener('DOMContentLoaded', () => {
    // --- IMPORTANT: Backend URL Hardcoded (To avoid undefined error) ---
    // API_BASE_URL and SERVER_URL are global from config.js


    const urlParams = new URLSearchParams(window.location.search);
    const category = urlParams.get('category');

    const categoryTitle = document.getElementById('category-title');
    const productContainer = document.getElementById('product-container');

    // --- Helper to format image URL (Local fallback) ---
    function getImageUrl(imagePath) {
        if (!imagePath) return 'https://via.placeholder.com/150x150.png?text=No+Image';
        if (imagePath.startsWith('http')) return imagePath;
        const cleanPath = imagePath.replace(/\\/g, '/');
        const finalPath = cleanPath.startsWith('/') ? cleanPath.substring(1) : cleanPath;
        return `${SERVER_URL}/${finalPath}`;
    }

    // --- Set Title ---
    if (category) {
        if (categoryTitle) categoryTitle.textContent = category;
    } else {
        if (categoryTitle) categoryTitle.textContent = 'All Products';
    }

    // --- Fetch Products Function ---
    async function fetchCategoryProducts(categoryName = '') {
        if (!productContainer) return;

        productContainer.innerHTML = '<p style="text-align: center;">Loading products...</p>';

        try {
            // URL তৈরি করা
            const url = categoryName
                ? `${API_BASE_URL}/products?category=${encodeURIComponent(categoryName)}`
                : `${API_BASE_URL}/products`;

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const products = await response.json();
            productContainer.innerHTML = '';

            // যদি কোনো প্রোডাক্ট না থাকে
            if (products.length === 0) {
                productContainer.innerHTML = `
                    <div class="no-results" style="display: flex; flex-direction: column; align-items: center; text-align: center; margin-top: 50px; gap: 15px; padding: 20px;">
                        <i class="fas fa-box-open" style="font-size: 3rem; color: #ccc; margin-bottom: 10px;"></i>
                        <h3 style="margin: 0; color: #555;">No Products Found</h3>
                        <p style="color: #777; margin: 0;">Sorry, there are no products available in this category right now.</p>
                        <button class="confirm-order-btn" onclick="window.location.href='index.html'" style="margin-top: 10px; width: auto; padding: 10px 25px;">Go Back</button>
                    </div>
                `;
                return;
            }

            // ইউজার এডমিন কিনা চেক করা
            const userStr = localStorage.getItem('user');
            const user = userStr ? JSON.parse(userStr) : null;
            const isAdmin = user && user.role === 'admin';

            // প্রোডাক্ট রেন্ডার করা
            products.forEach(product => {
                // প্রাইস ক্যালকুলেশন (যাতে NaN না আসে)
                const rawPrice = product.offerPrice || product.regularPrice || product.price || 0;
                const priceToDisplay = Number(rawPrice).toFixed(2);

                const productCard = document.createElement('div');
                productCard.className = 'product-card';

                const buttonHtml = isAdmin ? '' : '<button class="btn-order-green btn-add-to-cart">Add to Cart</button>';

                productCard.innerHTML = `
                    <div class="product-click-area" onclick="window.location.href='product-details.html?id=${product._id}'" style="cursor: pointer;">
                        <img src="${getImageUrl(product.image)}" alt="${product.name}" class="product-img">
                        <div class="product-info">
                            <h4>${product.name}</h4>
                            <p class="price">
                                ${(product.offerPrice && Number(product.offerPrice) > 0) ?
                        `<del style="color: #999; font-size: 0.9em; margin-right: 5px;">${Number(product.regularPrice || product.price).toFixed(2)}</del> 
                                 <span class="new-price" style="font-weight: bold; color: var(--primary-orange);">${Number(product.offerPrice).toFixed(2)} BDT</span>`
                        : `<span class="new-price">${priceToDisplay} BDT</span>`}
                            </p>
                        </div>
                    </div>
                    <div style="padding: 0 0.5rem 0.5rem;">
                        ${buttonHtml}
                    </div>
                `;
                productContainer.appendChild(productCard);

                // --- Add to Cart Logic ---
                if (!isAdmin) {
                    const addToCartBtn = productCard.querySelector('.btn-add-to-cart');
                    if (addToCartBtn) {
                        addToCartBtn.addEventListener('click', () => {
                            // আমরা global.js এর addToCart ফাংশন ব্যবহার করছি
                            // এটি কনসিস্টেন্সি বজায় রাখবে এবং টোকেন অটোমেটিক হ্যান্ডেল করবে
                            if (window.addToCart) {
                                window.addToCart(product);
                            } else {
                                alert("System Error: addToCart function missing. Please reload.");
                            }
                        });
                    }
                }
            });

        } catch (error) {
            console.error('Error fetching products:', error);
            if (productContainer) {
                productContainer.innerHTML = '<p style="text-align: center; color: red;">Failed to load products. Check console for details.</p>';
            }
        }
    }

    // ফাংশন কল করা
    fetchCategoryProducts(category);
});