/* ==========================================================================
    GALERIE PRODUIT (SLIDER + THUMBNAILS)
    Version : Décorrélation + Accessibilité Clavier Intégrée
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  const track = document.getElementById('slider-track');
  const thumbContainer = document.querySelector('.thumbnails-container');
  if (!track) return;

  const slides = Array.from(track.children);
  const thumbnails = Array.from(document.querySelectorAll('.thumbnail'));
  const dots = Array.from(document.querySelectorAll('.dot'));
  const nextButton = document.querySelector('.slider-btn.next');
  const prevButton = document.querySelector('.slider-btn.prev');

  let animationID;
  let isJumping = false;

  // --- 1. FONCTION : MISE À JOUR DE L'INTERFACE ---
  const updateUI = (index) => {
    [thumbnails, dots].forEach(group => {
      group.forEach((el, i) => {
        const isActive = (i === index);
        el.classList.toggle('active', isActive);
        el.classList.toggle('is-active', isActive);

        // Mise à jour ARIA dynamique
        if (el.classList.contains('thumbnail')) {
          el.setAttribute('aria-current', isActive ? 'true' : 'false');
        } else {
          el.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        }
      });
    });

    if (thumbContainer && thumbnails[index]) {
      const activeT = thumbnails[index];
      const targetS = activeT.offsetLeft - (thumbContainer.offsetWidth / 2) + (activeT.offsetWidth / 2);
      thumbContainer.scrollLeft = targetS;
    }

    if (prevButton) {
      prevButton.style.opacity = index === 0 ? '0.3' : '1';
      prevButton.style.pointerEvents = index === 0 ? 'none' : 'auto';
    }
    if (nextButton) {
      nextButton.style.opacity = index === slides.length - 1 ? '0.3' : '1';
      nextButton.style.pointerEvents = index === slides.length - 1 ? 'none' : 'auto';
    }
  };

  // --- 2. MOTEUR D'ANIMATION ---
  const smoothScroll = (targetX, duration) => {
    const startX = track.scrollLeft;
    const distance = targetX - startX;
    let startTime = null;

    if (animationID) cancelAnimationFrame(animationID);

    const animation = (currentTime) => {
      if (startTime === null) startTime = currentTime;
      const timeElapsed = currentTime - startTime;
      const progress = Math.min(timeElapsed / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 4);

      track.scrollLeft = startX + (distance * ease);

      if (timeElapsed < duration) {
        animationID = requestAnimationFrame(animation);
      } else {
        track.scrollLeft = targetX;
        isJumping = false;
      }
    };
    animationID = requestAnimationFrame(animation);
  };

  const goTo = (index, manual = false) => {
    if (index < 0 || index >= slides.length) return;
    if (manual) {
      isJumping = true;
      updateUI(index);
    }
    const slideW = slides[0].clientWidth;
    const currentI = Math.round(track.scrollLeft / slideW);
    const duration = Math.abs(index - currentI) <= 1 ? 600 : 1400;
    smoothScroll(slides[index].offsetLeft, duration);
  };

  // --- 3. ÉVÉNEMENTS CLICS ---
  thumbnails.forEach((t, i) => t.addEventListener('click', () => goTo(i, true)));
  dots.forEach((d, i) => d.addEventListener('click', () => goTo(i, true)));

  if (nextButton) nextButton.addEventListener('click', () => {
    const i = Math.round(track.scrollLeft / slides[0].clientWidth) + 1;
    goTo(i, true);
  });
  if (prevButton) prevButton.addEventListener('click', () => {
    const i = Math.round(track.scrollLeft / slides[0].clientWidth) - 1;
    goTo(i, true);
  });

  // --- 4. NAVIGATION CLAVIER (Focus sur la section gallery) ---
  const gallerySection = document.querySelector('.product-gallery');
  gallerySection.addEventListener('keydown', (e) => {
    const currentI = Math.round(track.scrollLeft / slides[0].clientWidth);

    if (e.key === 'ArrowRight') {
      e.preventDefault(); // Empêche le scroll de la page
      goTo(currentI + 1, true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(currentI - 1, true);
    }
  });

  // --- 5. DRAG & DROP ---
  let isDown = false, startX, scrollL, dragD = 0;

  // Nouvelle fonction utilitaire blindée pour récupérer la position X
  const getPositionX = (e) => {
    return e.type.includes('mouse') ? e.pageX : e.touches[0].pageX;
  };

  const startDragging = (e) => {
    isDown = true;
    isJumping = false;
    track.classList.add('active');

    // On utilise notre nouvelle fonction ici
    startX = getPositionX(e) - track.offsetLeft;
    scrollL = track.scrollLeft;
    if (animationID) cancelAnimationFrame(animationID);
  };

  const stopDragging = () => {
    if (!isDown) return;
    isDown = false;
    track.classList.remove('active');

    // Sécurité : on recalcule la largeur de la slide au moment de l'arrêt
    const slideW = slides[0].clientWidth;
    const index = Math.round(track.scrollLeft / slideW);
    goTo(index, false);
  };

  const moveDragging = (e) => {
    if (!isDown) return;

    // Et on l'utilise ici aussi (fini l'erreur de la ligne 137 !)
    const x = getPositionX(e) - track.offsetLeft;
    dragD = (x - startX) * 2;
    track.scrollLeft = scrollL - dragD;
  };

  track.addEventListener('mousedown', startDragging);
  window.addEventListener('mouseup', stopDragging);
  track.addEventListener('mousemove', moveDragging);

  track.addEventListener('touchstart', startDragging, { passive: true });
  window.addEventListener('touchend', stopDragging);
  track.addEventListener('touchmove', moveDragging, { passive: true });

  // --- 6. OBSERVER ---
  const observer = new IntersectionObserver((entries) => {
    if (isJumping) return;
    entries.forEach(entry => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
        const index = parseInt(entry.target.getAttribute('data-index'));
        updateUI(index);
      }
    });
  }, { root: track, threshold: 0.5 });

  slides.forEach(slide => observer.observe(slide));
  updateUI(0);
});