document.addEventListener('DOMContentLoaded', () => {

  /* ============================================================
     1. GESTION DE L'ACCESSIBILITÉ (INERT) & RESIZE
     ============================================================ */
  const primaryNav = document.querySelector('.primary-navigation');
  // Adapte ce 64em (1024px) à la valeur de ton breakpoint dans le CSS (ex: 48em ou 64em)
  const mediaQuery = window.matchMedia('(min-width: 64em)');

  function handleInert() {
    if (!primaryNav) return;

    // Si on est sur Desktop (mediaQuery match) OU si le menu est ouvert
    const isDesktop = mediaQuery.matches;
    const isOpen = primaryNav.getAttribute('data-visible') === "true";

    if (isDesktop || isOpen) {
      // Menu accessible (tabulation possible)
      primaryNav.removeAttribute('inert');
    } else {
      // Mobile fermé : Menu ignoré par la tabulation
      primaryNav.setAttribute('inert', '');
    }
  }

  // Vérification au chargement
  handleInert();

  // Vérification quand on redimensionne la fenêtre
  mediaQuery.addEventListener('change', handleInert);

  /* ============================================================
   MAGIC LINE (Version Zen)
   ============================================================ */
  const header = document.querySelector('.primary-header');
  const navList = document.querySelector('.primary-navigation__list');
  const indicator = document.querySelector('.active-indicator');
  const items = document.querySelectorAll('.primary-navigation__item');

  if (header && indicator && navList) {
    let leaveTimeout;

    function moveIndicator(element) {
      if (!element) return;
      // Position par rapport au parent <ul> : simple et ultra-stable
      const { offsetLeft, offsetWidth } = element;

      indicator.style.width = `${offsetWidth}px`;
      indicator.style.transform = `translateX(${offsetLeft}px)`;
    }

    items.forEach(item => {
      item.addEventListener('mouseenter', () => {
        // On stoppe le retour en arrière si on survole un nouveau lien
        clearTimeout(leaveTimeout);

        indicator.style.opacity = '1';
        moveIndicator(item);
      });
    });

    navList.addEventListener('mouseleave', () => {
      const activeItem = document.querySelector('.primary-navigation__item.active');

      // Le "Retour Paresseux" : on attend 150ms avant de bouger
      leaveTimeout = setTimeout(() => {
        if (activeItem) {
          moveIndicator(activeItem);
        } else {
          indicator.style.opacity = '0';
        }
      }, 600); // <-- Patience de la ligne (150 à 600, pas + de 600)
    });

    // Initialisation au chargement et au redimensionnement
    const handleInit = () => {
      const activeItem = document.querySelector('.primary-navigation__item.active');
      if (activeItem) {
        indicator.style.transition = 'none'; // Pas d'animation au chargement
        moveIndicator(activeItem);
        indicator.style.opacity = '1';
        // On réactive les transitions après le placement initial
        setTimeout(() => indicator.style.transition = '', 50);
      }
    };

    window.addEventListener('load', handleInit);
    window.addEventListener('resize', handleInit);
    handleInit();
  }

  /* ============================================================
     MENU MOBILE (Drawer)
     ============================================================ */
  const navToggle = document.querySelector('.nav-toggle');
  const overlay = document.querySelector('.overlay');

  if (navToggle && primaryNav && overlay) {

    function openMenu() {
      primaryNav.setAttribute('data-visible', "true");
      navToggle.setAttribute('aria-expanded', "true");
      overlay.setAttribute('data-visible', "true");
      document.body.classList.add('noscroll');

      // IMPORTANT : On rend le menu accessible à la tabulation
      handleInert();
    }

    function closeMenu() {
      primaryNav.setAttribute('data-visible', "false");
      navToggle.setAttribute('aria-expanded', "false");
      overlay.setAttribute('data-visible', "false");
      document.body.classList.remove('noscroll');
      primaryNav.style.transform = '';

      // IMPORTANT : On rend le menu inerte (invisible à la tabulation)
      handleInert();
    }

    navToggle.addEventListener('click', () => {
      const isVisible = primaryNav.getAttribute('data-visible') === "true";
      isVisible ? closeMenu() : openMenu();
    });

    overlay.addEventListener('click', closeMenu);

    document.addEventListener('keydown', (e) => {
      if (e.key === "Escape" && primaryNav.getAttribute('data-visible') === "true") {
        closeMenu();
        navToggle.focus();
      }
    });

    // DRAG TO CLOSE
    let startX = 0;
    let isDragging = false;

    // 1. Début du drag
    primaryNav.addEventListener('pointerdown', (e) => {
      if (primaryNav.getAttribute('data-visible') !== "true") return;

      // Sécurité : on capture le pointeur dans un bloc try/catch 
      // car le navigateur peut le refuser si on glisse trop vite
      try {
        primaryNav.setPointerCapture(e.pointerId);
      } catch (err) {
        return;
      }

      startX = e.clientX;
      isDragging = true;
      primaryNav.style.transition = 'none';
    });

    // 2. Mouvement
    primaryNav.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const diffX = e.clientX - startX;

      if (diffX < 0) {
        primaryNav.style.transform = `translateX(${diffX}px)`;

        if (diffX < -20) {
          navToggle.setAttribute('aria-expanded', "false");
        } else {
          navToggle.setAttribute('aria-expanded', "true");
        }
      }
    });

    // 3. Fonction commune pour relâcher ou annuler le drag
    function endDrag(e) {
      if (!isDragging) return;
      isDragging = false;
      primaryNav.style.transition = ''; // On remet la transition douce

      // On libère proprement le pointeur
      try {
        primaryNav.releasePointerCapture(e.pointerId);
      } catch (err) { }

      const diffX = e.clientX - startX;

      if (diffX < -75) {
        closeMenu();
      } else {
        primaryNav.style.transform = '';
        navToggle.setAttribute('aria-expanded', "true");
      }
    }

    // 4. Les deux événements de fin (Relâché normal ou Interruption système)
    primaryNav.addEventListener('pointerup', endDrag);
    primaryNav.addEventListener('pointercancel', endDrag);
  }

  /* ============================================================
    LIGHTBOX
    ============================================================ */

  // --- SÉLECTION DES ÉLÉMENTS ---
  const sliderTrack = document.getElementById('slider-track');
  const lightbox = document.getElementById('lightbox-dialog');
  const closeLightboxBtn = document.querySelector('.lightbox-close');

  // Éléments internes à la lightbox
  const lightboxMainImg = document.querySelector('.lightbox-main-img');
  const lightboxThumbnails = document.querySelectorAll('.lightbox-thumbnails .thumbnail');
  const lightboxPrevBtn = document.querySelector('.lightbox-carousel .slider-btn.prev');
  const lightboxNextBtn = document.querySelector('.lightbox-carousel .slider-btn.next');

  // Nos images HD (celles du desktop)
  const imagesHD = [
    'images/image-product-1.jpg',
    'images/image-product-2.jpg',
    'images/image-product-3.jpg',
    'images/image-product-4.jpg'
  ];

  let currentLightboxIndex = 0;
  let isDragging = false;
  let startX = 0;

  // On détecte quand on commence à toucher/cliquer
  sliderTrack.addEventListener('mousedown', (e) => {
    isDragging = false;
    startX = e.pageX;
  });

  // Si la souris bouge de plus de 10px, on considère que c'est un drag, pas un clic
  sliderTrack.addEventListener('mousemove', (e) => {
    if (Math.abs(e.pageX - startX) > 10) {
      isDragging = true;
    }
  });

  // --- FONCTION DE MISE À JOUR ---
  function updateLightboxImage(index) {
    // 1. Mise à jour de la source de l'image
    lightboxMainImg.src = imagesHD[index];

    // 2. Nettoyage des classes "active" sur toutes les vignettes
    lightboxThumbnails.forEach(thumb => thumb.classList.remove('active'));

    // 3. Ajout de la classe "active" sur la bonne vignette
    lightboxThumbnails[index].classList.add('active');

    // 4. On sauvegarde le nouvel index
    currentLightboxIndex = index;
  }

  // --- ÉVÉNEMENTS LIGHTBOX (Navigation) ---

  // Clic sur les miniatures de la lightbox
  lightboxThumbnails.forEach((thumbnail) => {
    thumbnail.addEventListener('click', () => {
      // On récupère le data-index depuis le HTML (converti en nombre)
      const index = parseInt(thumbnail.dataset.index);
      updateLightboxImage(index);
    });
  });

  // Clic sur "Précédent"
  lightboxPrevBtn.addEventListener('click', () => {
    let newIndex = currentLightboxIndex - 1;
    if (newIndex < 0) newIndex = imagesHD.length - 1; // Boucle vers la fin
    updateLightboxImage(newIndex);
  });

  // Clic sur "Suivant"
  lightboxNextBtn.addEventListener('click', () => {
    let newIndex = currentLightboxIndex + 1;
    if (newIndex >= imagesHD.length) newIndex = 0; // Boucle vers le début
    updateLightboxImage(newIndex);
  });


  // Ouverture de la lightbox
  sliderTrack.addEventListener('click', (e) => {
    // SI on est en train de défiler (isDragging), on STOPPE l'ouverture
    if (isDragging) {
      e.preventDefault();
      return;
    }

    if (e.target.tagName === 'IMG') {
      const clickedSlide = e.target.closest('.slider-slide');
      if (clickedSlide) {
        const indexToOpen = parseInt(clickedSlide.dataset.index);
        updateLightboxImage(indexToOpen);
      }
      lightbox.showModal();
    }
  });

  // Fermer via la croix
  closeLightboxBtn.addEventListener('click', () => {
    lightbox.close();
  });

  // Fermer via clic à l'extérieur
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) {
      lightbox.close();
      // Note: si ajout ultérieur de padding sur le dialog, 
      // le clic sur le padding pourrait fermer la modale 
      // (car le padding fait partie de l'élément)
    }
  });


  /* ============================================================
   PRODUCT FORM & CART (Panier)
   ============================================================ */

  // 1. Cibler les éléments
  const productForm = document.getElementById('add-to-cart-form');
  const quantityInput = document.getElementById('quantity-value');
  const btnMinus = document.getElementById('btn-minus');
  const btnPlus = document.getElementById('btn-plus');
  const cartToggleBtn = document.querySelector('.cart-toggle');
  const cartBadge = document.querySelector('.cart-count');
  const cartContent = document.querySelector('.cart-content');
  const limitWarning = document.getElementById('limit-warning');

  // 2. L'état global
  const MAX_ITEMS = 10;
  const productPrice = 125.00;
  let currentQuantity = 0;
  let totalItemsInCart = 0;
  let warningTimeout;

  // 3. Fonction : Mise à jour du stepper (chiffre et état des boutons)
  function updateStepperUI() {
    if (quantityInput) quantityInput.textContent = currentQuantity;

    // On agit sur la propriété native .disabled directement
    if (btnMinus) {
      btnMinus.disabled = currentQuantity <= 0;
    }

    const availableToAdd = MAX_ITEMS - totalItemsInCart;
    btnPlus?.classList.toggle('at-limit', currentQuantity >= availableToAdd);
  }

  // function updateStepperUI() {
  //   if (!quantityInput) return;

  //   quantityInput.textContent = currentQuantity;

  //   // On bloque le bouton "Moins" à 0
  //   if (btnMinus) btnMinus.disabled = currentQuantity <= 0;

  //   // On ne met PAS de .disabled sur le bouton Plus pour capter le "clic de trop"
  //   // Mais on ajoute une classe pour le style visuel
  //   if (btnPlus) {
  //     const availableToAdd = MAX_ITEMS - totalItemsInCart;
  //     btnPlus.classList.toggle('at-limit', currentQuantity >= availableToAdd);
  //   }
  // }

  // 4. Fonction : Mise à jour du panier visuel (Popover)
  function updateCartUI() {
    if (totalItemsInCart > 0) {
      cartBadge.textContent = totalItemsInCart;
      cartBadge.style.display = 'flex';

      // Animation du badge
      cartBadge.classList.remove('animate-pop');
      void cartBadge.offsetWidth;
      cartBadge.classList.add('animate-pop');

      if (cartToggleBtn) {
        cartToggleBtn.setAttribute('aria-label', `View your shopping cart, ${totalItemsInCart} items inside`);
      }
    } else {
      cartBadge.style.display = 'none';
      if (cartToggleBtn) {
        cartToggleBtn.setAttribute('aria-label', 'View your shopping cart, it is currently empty');
      }
    }

    // Contenu vide
    if (totalItemsInCart === 0) {
      cartContent.innerHTML = `<p class="empty-msg">Your cart is empty.</p>`;
      return;
    }

    // Contenu avec produits
    const totalPrice = (productPrice * totalItemsInCart).toFixed(2);
    cartContent.innerHTML = `
    <div class="cart-item">
      <img src="images/image-product-1-thumbnail.jpg" alt="Sneakers" class="cart-item-thumbnail">
      <div class="cart-item-details">
        <p>Fall Limited Edition Sneakers</p>
        <p>$${productPrice.toFixed(2)} x ${totalItemsInCart} <strong class="cart-total-price">$${totalPrice}</strong></p>
      </div>
      <button type="button" class="cart-delete-btn" aria-label="Remove item from cart">
        <svg width="14" height="16" xmlns="http://www.w3.org/2000/svg"><path d="M0 2.625V1.75C0 1.334.334 1 .75 1h3.5l.294-.584A.741.741 0 0 1 5.213 0h3.571a.75.75 0 0 1 .672.416L9.75 1h3.5c.416 0 .75.334.75.75v.875a.376.376 0 0 1-.375.375H.375A.376.376 0 0 1 0 2.625Zm13 1.75V14.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 1 14.5V4.375C1 4.169 1.169 4 1.375 4h11.25c.206 0 .375.169.375.375ZM4.5 6.5c0-.275-.225-.5-.5-.5s-.5.225-.5.5v7c0 .275.225.5.5.5s.5-.225.5-.5v-7Zm3 0c0-.275-.225-.5-.5-.5s-.5.225-.5.5v7c0 .275.225.5.5.5s.5-.225.5-.5v-7Zm3 0c0-.275-.225-.5-.5-.5s-.5.225-.5.5v7c0 .275.225.5.5.5s.5-.225.5-.5v-7Z" fill-rule="nonzero"/></svg>
      </button>
    </div>
    <button class="btn-primary btn-checkout">Checkout</button>
  `;

    const deleteBtn = cartContent.querySelector('.cart-delete-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        totalItemsInCart = 0;
        updateCartUI();
        updateStepperUI();
        // On cache l'alerte si on vide le panier
        // if (limitWarning) limitWarning.setAttribute('hidden', '');
        // CORRECTION : On nettoie les classes au lieu de remettre l'attribut
        limitWarning?.classList.remove('is-visible', 'shake');
      });
    }
  }

  // 5. Initialisation des événements
  if (productForm && quantityInput && btnPlus && btnMinus) {

    updateStepperUI();

    btnPlus.addEventListener('click', () => {
      const availableToAdd = MAX_ITEMS - totalItemsInCart;

      if (currentQuantity < availableToAdd) {
        currentQuantity++;
        // Si limitWarning existe, on enlève la classe. Sinon, rien ne se passe.
        limitWarning?.classList.remove('is-visible');

        // Si on a pu ajouter un article, on annule aussi le chrono en cours
        clearTimeout(warningTimeout);
      }
      else {
        // ON EST À 10 : Affichage et animation
        limitWarning?.classList.add('is-visible');

        // L'astuce du reflow fonctionne aussi avec ?.
        limitWarning?.classList.remove('shake');
        void limitWarning?.offsetWidth;
        limitWarning?.classList.add('shake');

        // --- LE FAMEUX SETTIMEOUT ---
        // 1. On annule l'ancien chrono (au cas où l'utilisateur spamme le clic)
        clearTimeout(warningTimeout);

        // 2. On lance le nouveau chrono (ex: 3000 millisecondes = 3 secondes)
        warningTimeout = setTimeout(() => {
          limitWarning.classList.remove('is-visible');
        }, 3000);
      }
      updateStepperUI();
    });

    btnMinus.addEventListener('click', () => {
      if (currentQuantity > 0) {
        currentQuantity--;
        // On nettoie l'alerte sans condition 'if' lourde
        limitWarning?.classList.remove('is-visible');
        updateStepperUI();
      }
    });

    productForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (currentQuantity === 0) return;

      totalItemsInCart += currentQuantity;
      updateCartUI();

      currentQuantity = 0;
      updateStepperUI();

      // SÉCURITÉ : On efface l'alerte à chaque fois qu'on valide un ajout
      limitWarning?.classList.remove('is-visible', 'shake');
    });
  }

  // 6. Lancement initial
  updateCartUI();
});


/* ============================================================
 PRODUCT FORM & CART (Panier)
 ============================================================ */
/*
// 1. Cibler les éléments
const productForm = document.getElementById('add-to-cart-form');
const quantityInput = document.getElementById('quantity-value'); // Ton fameux span
const btnMinus = document.getElementById('btn-minus');
const btnPlus = document.getElementById('btn-plus');
const cartToggleBtn = document.querySelector('.cart-toggle');
const cartBadge = document.querySelector('.cart-count');
const cartContent = document.querySelector('.cart-content');
const limitWarning = document.getElementById('limit-warning');

// 2. L'état global
let currentQuantity = 0;
const MAX_ITEMS = 10;
let totalItemsInCart = 0;
const productPrice = 125.00;

// 3. Fonction : Mise à jour du stepper (+ et -)
function updateStepperUI() {
  quantityInput.textContent = currentQuantity;

  // 1. Le bouton "Moins"
  btnMinus.disabled = currentQuantity <= 0;

  // 2. Le bouton "Plus" (Lui, il bloque toujours à la limite)
  const availableToAdd = MAX_ITEMS - totalItemsInCart;
  // btnPlus.disabled = currentQuantity >= availableToAdd;

  // 3. La parade pour le message d'alerte
  if (limitWarning) {
    // Le message s'affiche UNIQUEMENT si on a atteint le maximum POSSIBLE
    // et qu'il reste encore des articles en stock théorique (pour ne pas l'afficher à 0)
    if (totalItemsInCart + currentQuantity >= MAX_ITEMS && MAX_ITEMS > 0) {
      limitWarning.removeAttribute('hidden');
    } else {
      limitWarning.setAttribute('hidden', '');
    }
  }
}

// 4. Fonction : Mise à jour du panier visuel
function updateCartUI() {
  // --- Mise à jour du badge et de l'accessibilité ---
  if (totalItemsInCart > 0) {
    cartBadge.textContent = totalItemsInCart;
    cartBadge.style.display = 'flex';

    cartBadge.classList.remove('animate-pop');
    void cartBadge.offsetWidth;
    cartBadge.classList.add('animate-pop');

    if (cartToggleBtn) {
      cartToggleBtn.setAttribute('aria-label', `View your shopping cart, ${totalItemsInCart} items inside`);
    }
  } else {
    cartBadge.style.display = 'none';

    if (cartToggleBtn) {
      cartToggleBtn.setAttribute('aria-label', 'View your shopping cart, it is currently empty');
    }
  }

  // --- Mise à jour du contenu Popover ---
  if (totalItemsInCart === 0) {
    cartContent.innerHTML = `<p class="empty-msg">Your cart is empty.</p>`;
    return;
  }

  const totalPrice = (productPrice * totalItemsInCart).toFixed(2);

  cartContent.innerHTML = `
<div class="cart-item">
  <img src="images/image-product-1-thumbnail.jpg" alt="Fall Limited Edition Sneakers" class="cart-item-thumbnail">
  
  <div class="cart-item-details">
    <p>Fall Limited Edition Sneakers</p>
    <p>$${productPrice.toFixed(2)} x ${totalItemsInCart} <strong class="cart-total-price">$${totalPrice}</strong></p>
  </div>
  
  <button type="button" class="cart-delete-btn" aria-label="Remove item from cart">
    <svg width="14" height="16" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><defs><path d="M0 2.625V1.75C0 1.334.334 1 .75 1h3.5l.294-.584A.741.741 0 0 1 5.213 0h3.571a.75.75 0 0 1 .672.416L9.75 1h3.5c.416 0 .75.334.75.75v.875a.376.376 0 0 1-.375.375H.375A.376.376 0 0 1 0 2.625Zm13 1.75V14.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 1 14.5V4.375C1 4.169 1.169 4 1.375 4h11.25c.206 0 .375.169.375.375ZM4.5 6.5c0-.275-.225-.5-.5-.5s-.5.225-.5.5v7c0 .275.225.5.5.5s.5-.225.5-.5v-7Zm3 0c0-.275-.225-.5-.5-.5s-.5.225-.5.5v7c0 .275.225.5.5.5s.5-.225.5-.5v-7Zm3 0c0-.275-.225-.5-.5-.5s-.5.225-.5.5v7c0 .275.225.5.5.5s.5-.225.5-.5v-7Z" id="a"/></defs><use fill-rule="nonzero" xlink:href="#a"/></svg>
  </button>
</div>
<button class="btn-primary btn-checkout">Checkout</button>
`;

  // Écouteur pour la corbeille générée dynamiquement
  const deleteBtn = cartContent.querySelector('.cart-delete-btn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', () => {
      totalItemsInCart = 0;
      updateCartUI();
      // On prévient les boutons + et - que le panier est de nouveau vide !
      updateStepperUI();
    });
  }
}

// 5. Initialisation des événements
if (productForm && quantityInput && btnPlus && btnMinus) {

  updateStepperUI();

  btnPlus.addEventListener('click', () => {
    const availableToAdd = MAX_ITEMS - totalItemsInCart;

    if (currentQuantity < availableToAdd) {
      // Cas normal : on augmente
      currentQuantity++;
      if (limitWarning) limitWarning.setAttribute('hidden', '');
    } else {
      // CAS "11" : on bloque l'augmentation mais on affiche le message !
      if (limitWarning) limitWarning.removeAttribute('hidden');
    }

    updateStepperUI();
  });

  btnMinus.addEventListener('click', () => {
    if (currentQuantity > 0) {
      currentQuantity--;
      // Si on diminue, on n'est plus au max, donc on cache l'alerte
      if (limitWarning) limitWarning.setAttribute('hidden', '');
      updateStepperUI();
    }
  });

  productForm.addEventListener('submit', (e) => {
    e.preventDefault();

    if (currentQuantity === 0) return;

    totalItemsInCart += currentQuantity;
    updateCartUI();

    currentQuantity = 0;
    updateStepperUI();
  });
}

// 6. Lancement initial
updateCartUI();
*/
