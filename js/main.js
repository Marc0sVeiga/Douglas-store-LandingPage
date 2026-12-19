const content = window.douglasStoreContent;

if (!content) {
  throw new Error("O conteúdo da Douglas Store não foi carregado.");
}

const requireElement = (selector, root = document) => {
  const element = root.querySelector(selector);

  if (!element) {
    throw new Error(`Elemento obrigatório não encontrado: ${selector}`);
  }

  return element;
};

const createTextElement = (tagName, className, text) => {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
};

const renderNavigation = () => {
  const categoryPage = document.body.dataset.categoryPage;

  document.querySelectorAll("[data-navigation-list]").forEach((list) => {
    const fragment = document.createDocumentFragment();

    content.navigation.forEach((item) => {
      const listItem = document.createElement("li");
      const link = document.createElement("a");
      link.href = item.category
        ? window.douglasStorePath(`${item.category}/`)
        : `${categoryPage ? window.douglasStorePath() : ""}#${item.anchor}`;
      link.textContent = item.label;

      if (item.category && item.category === categoryPage) {
        link.setAttribute("aria-current", "page");
      }

      listItem.append(link);
      fragment.append(listItem);
    });

    list.replaceChildren(fragment);
  });
};

const renderHero = () => {
  const panels = requireElement("[data-hero-panels]");
  const controls = requireElement("[data-hero-controls]");
  const template = requireElement("[data-hero-slide-template]");

  content.categories.forEach((category, index) => {
    const slideFragment = template.content.cloneNode(true);
    const toggle = requireElement(".hero-slide-toggle", slideFragment);
    const article = requireElement(".hero-slide", slideFragment);
    const heading = requireElement("[data-slide-title]", slideFragment);
    const figure = requireElement(".hero-figure", slideFragment);

    toggle.id = `hero-${category.id}`;
    toggle.hidden = true;
    toggle.checked = category.id === content.defaultCategory;

    article.id = category.id;
    article.setAttribute("aria-label", category.slideLabel);
    if (index === 0) article.classList.add("hero-slide--initial");

    requireElement("[data-slide-badge]", slideFragment).textContent =
      category.badge;
    requireElement("[data-slide-eyebrow]", slideFragment).textContent =
      category.eyebrow;

    const title = document.createElement(index === 0 ? "h1" : "h2");
    title.className = heading.className;
    category.title.forEach((part) => {
      if (typeof part === "string") {
        title.append(document.createTextNode(part));
      } else {
        title.append(createTextElement("em", "", part.text));
      }
    });
    heading.replaceWith(title);

    if (category.description) {
      requireElement("[data-slide-description]", slideFragment).textContent =
        category.description;
    } else {
      requireElement("[data-slide-description]", slideFragment).remove();
    }

    const contactLink = requireElement("[data-slide-contact]", slideFragment);
    contactLink.href = window.douglasStorePath(`${category.id}/`);
    contactLink.textContent = category.buttonLabel;
    contactLink.removeAttribute("target");
    contactLink.removeAttribute("rel");

    if (category.figureModifier) {
      figure.classList.add(category.figureModifier);
    }
    const image = requireElement("[data-slide-image]", slideFragment);
    image.src = window.douglasStorePath(category.image);
    image.alt = category.imageAlt;

    panels.append(slideFragment);
  });

  const previous = document.createElement("div");
  previous.className = "carousel-navigation carousel-navigation--previous";
  const dots = document.createElement("div");
  dots.className = "carousel-dots";
  dots.setAttribute("aria-label", "Ir para uma categoria");
  const next = document.createElement("div");
  next.className = "carousel-navigation carousel-navigation--next";

  content.categories.forEach((category, index) => {
    const previousCategory =
      content.categories[(index - 1 + content.categories.length) % content.categories.length];
    const nextCategory =
      content.categories[(index + 1) % content.categories.length];

    previous.append(createCarouselControl(previousCategory, "‹"));
    next.append(createCarouselControl(nextCategory, "›"));

    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "carousel-dot";
    dot.dataset.carouselTarget = category.id;
    dot.setAttribute("aria-label", `Ir para ${category.label}`);
    dot.setAttribute("aria-controls", category.id);
    if (category.id === content.defaultCategory) {
      dot.setAttribute("aria-current", "true");
    }
    dots.append(dot);
  });

  dots.setAttribute("role", "group");
  controls.replaceChildren(previous, dots, next);
};

const createCarouselControl = (category, symbol) => {
  const control = document.createElement("button");
  control.type = "button";
  control.className = "carousel-button";
  control.dataset.carouselTarget = category.id;
  control.setAttribute("aria-controls", category.id);
  control.setAttribute("aria-label", `Ir para ${category.label.toLowerCase()}`);

  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.textContent = symbol;
  control.append(icon);
  return control;
};

const createLookbookItem = (item) => {
  const listItem = document.createElement("li");
  listItem.className = `lookbook-item lookbook-item--${item.variant}`;

  const figure = document.createElement("figure");
  figure.className = "lookbook-card";

  const imageButton = document.createElement("button");
  imageButton.type = "button";
  imageButton.className = "lookbook-image-button";
  imageButton.dataset.lookbookImage = "";
  imageButton.setAttribute("aria-label", `Ampliar imagem: ${item.alt}`);

  const image = document.createElement("img");
  image.src = window.douglasStorePath(item.src);
  image.alt = item.alt;
  image.loading = "lazy";
  image.decoding = "async";

  imageButton.append(image);
  figure.append(imageButton);
  listItem.append(figure);
  return listItem;
};

const renderLookbook = (items, grid, enablePagination = false) => {
  const pageSize = enablePagination
    ? 9
    : items.length > 0
      ? items.length
      : 1;
  const pageCount = Math.ceil(items.length / pageSize);
  let currentPage = 1;
  let pagination = null;

  if (enablePagination && pageCount > 1) {
    pagination = document.createElement("nav");
    pagination.className = "lookbook-pagination";
    pagination.setAttribute("aria-label", "Páginas do lookbook");

    for (let page = 1; page <= pageCount; page += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.lookbookPage = String(page);
      button.setAttribute("aria-label", `Página ${page} do lookbook`);
      button.textContent = String(page);
      if (page === currentPage) button.setAttribute("aria-current", "page");
      pagination.append(button);
    }

    pagination.addEventListener("click", (event) => {
      const button =
        event.target instanceof Element
          ? event.target.closest("button[data-lookbook-page]")
          : null;
      if (!button || !pagination.contains(button)) return;

      const nextPage = Number(button.dataset.lookbookPage);
      if (nextPage === currentPage) return;

      currentPage = nextPage;
      renderPage();

      grid
        .querySelector(".lookbook-image-button")
        ?.focus({ preventScroll: true });
      grid.closest(".lookbook-section")?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      });
    });
    grid.after(pagination);
  }

  const renderPage = () => {
    const start = (currentPage - 1) * pageSize;
    const fragment = document.createDocumentFragment();

    items
      .slice(start, start + pageSize)
      .forEach((item) => fragment.append(createLookbookItem(item)));
    grid.replaceChildren(fragment);

    if (pagination) {
      pagination.querySelectorAll("button[data-lookbook-page]").forEach((button) => {
        if (Number(button.dataset.lookbookPage) === currentPage) {
          button.setAttribute("aria-current", "page");
        } else {
          button.removeAttribute("aria-current");
        }
      });
    }
  };

  renderPage();
};

const renderCategoryLookbook = (category) => {
  const grid = requireElement("[data-category-lookbook-grid]");
  const items = content.lookbook.filter(
    (item) =>
      item.category === category || item.categories?.includes(category),
  );

  renderLookbook(items, grid);
  if (items.length > 0) return;

  const categoryLabel =
    content.categories.find((item) => item.id === category)?.label ?? category;
  const listItem = document.createElement("li");
  listItem.className = "category-lookbook-empty-item";
  const emptyState = document.createElement("article");
  emptyState.className = "category-empty-state";
  const heading = createTextElement(
    "h2",
    "",
    category === "infantil"
      ? "Em breve, novidades para os pequenos"
      : `Em breve, novidades em ${categoryLabel}`,
  );
  const message = createTextElement(
    "p",
    "",
    `Estamos preparando novidades para a categoria ${categoryLabel}.`,
  );
  const contactLink = createTextElement(
    "a",
    "category-empty-contact",
    "Chamar no WhatsApp",
  );
  contactLink.href = `https://wa.me/${content.whatsappNumber}?text=${encodeURIComponent(`Olá, quero saber sobre novidades da categoria ${categoryLabel}`)}`;
  contactLink.target = "_blank";
  contactLink.rel = "noopener noreferrer";
  contactLink.dataset.appLink = `whatsapp://send?phone=${content.whatsappNumber}&text=${encodeURIComponent(`Olá, quero saber sobre novidades da categoria ${categoryLabel}`)}`;

  emptyState.append(heading, message, contactLink);
  listItem.append(emptyState);
  grid.append(listItem);
};

const initLookbookLightbox = () => {
  const dialog = document.createElement("dialog");
  dialog.className = "lookbook-lightbox";
  dialog.setAttribute("aria-label", "Visualização ampliada da imagem");

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "lookbook-lightbox-close";
  closeButton.setAttribute("aria-label", "Fechar imagem ampliada");
  closeButton.setAttribute("autofocus", "");
  closeButton.textContent = "×";

  const buyLink = document.createElement("a");
  buyLink.className = "lookbook-lightbox-buy";
  buyLink.target = "_blank";
  buyLink.rel = "noopener noreferrer";
  buyLink.textContent = "Comprar pelo WhatsApp";

  const image = document.createElement("img");
  image.className = "lookbook-lightbox-image";

  dialog.append(closeButton, image, buyLink);
  document.body.append(dialog);

  let activeTrigger = null;
  let imageTriggers = [];
  let activeImageIndex = -1;
  let pointerStart = null;

  const showImage = (index) => {
    activeImageIndex = (index + imageTriggers.length) % imageTriggers.length;
    const thumbnail = imageTriggers[activeImageIndex].querySelector("img");
    if (!thumbnail) {
      throw new Error("A imagem do lookbook não foi encontrada.");
    }

    image.src = thumbnail.currentSrc || thumbnail.src;
    image.alt = thumbnail.alt;
    const message = `Olá! Tenho interesse neste produto: ${thumbnail.alt}\nImagem: ${image.src}`;
    buyLink.href =
      `https://wa.me/${content.whatsappNumber}?text=${encodeURIComponent(message)}`;
    buyLink.setAttribute("aria-label", `Comprar pelo WhatsApp: ${thumbnail.alt}`);
  };

  document.addEventListener("click", (event) => {
    const trigger =
      event.target instanceof Element
        ? event.target.closest("[data-lookbook-image]")
        : null;
    if (!trigger) return;

    activeTrigger = trigger;
    imageTriggers = [...document.querySelectorAll("[data-lookbook-image]")];
    showImage(imageTriggers.indexOf(trigger));
    dialog.showModal();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    event.preventDefault();
    showImage(activeImageIndex + (event.key === "ArrowRight" ? 1 : -1));
  });

  image.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0 || event.pointerType === "mouse") {
      return;
    }

    pointerStart = { x: event.clientX, y: event.clientY };
  });
  image.addEventListener("pointerup", (event) => {
    if (!pointerStart) return;

    const deltaX = event.clientX - pointerStart.x;
    const deltaY = event.clientY - pointerStart.y;
    pointerStart = null;

    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;

    showImage(activeImageIndex + (deltaX < 0 ? 1 : -1));
  });
  image.addEventListener("pointercancel", () => {
    pointerStart = null;
  });

  closeButton.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    activeTrigger?.focus();
    activeTrigger = null;
    imageTriggers = [];
    activeImageIndex = -1;
    pointerStart = null;
  });
};

const initHeroCarousel = () => {
  const carousel = document.querySelector(".hero-carousel");
  const slides = carousel?.querySelectorAll(".hero-slide-toggle");
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!carousel || !slides?.length) return;

  const controls = requireElement("[data-hero-controls]", carousel);
  const panels = requireElement("[data-hero-panels]", carousel);
  const syncCarouselControls = () => {
    const selectedSlide = [...slides].find((slide) => slide.checked);
    if (!selectedSlide) return;

    controls.querySelectorAll(".carousel-dot").forEach((dot) => {
      if (dot.dataset.carouselTarget === selectedSlide.id.replace(/^hero-/, "")) {
        dot.setAttribute("aria-current", "true");
      } else {
        dot.removeAttribute("aria-current");
      }
    });
  };

  carousel.addEventListener("change", syncCarouselControls);
  controls.addEventListener("click", (event) => {
    const control = event.target.closest("button[data-carousel-target]");
    if (!control) return;

    const targetSlide = [...slides].find(
      (slide) => slide.id === `hero-${control.dataset.carouselTarget}`,
    );
    if (!targetSlide || targetSlide.checked) return;

    targetSlide.checked = true;
    targetSlide.dispatchEvent(new Event("change", { bubbles: true }));
  });
  syncCarouselControls();

  if (reduceMotionQuery.matches) return;

  const presentationTime = 7000;
  let autoplayId = null;
  let pointerInside = false;
  let focusInside = false;
  const syncLiveMode = () => {
    panels.setAttribute(
      "aria-live",
      pointerInside || focusInside || reduceMotionQuery.matches ? "polite" : "off",
    );
  };
  const stopAutoplay = () => {
    window.clearTimeout(autoplayId);
    autoplayId = null;
  };

  const scheduleAutoplay = () => {
    stopAutoplay();
    syncLiveMode();
    if (pointerInside || focusInside || document.hidden || reduceMotionQuery.matches) return;

    autoplayId = window.setTimeout(() => {
      const currentIndex = [...slides].findIndex((slide) => slide.checked);
      const nextSlide = slides[(currentIndex + 1) % slides.length];

      nextSlide.checked = true;
      nextSlide.dispatchEvent(new Event("change", { bubbles: true }));
    }, presentationTime);
  };

  carousel.addEventListener("change", scheduleAutoplay);
  carousel.addEventListener("mouseenter", () => {
    pointerInside = true;
    stopAutoplay();
    syncLiveMode();
  });
  carousel.addEventListener("mouseleave", () => {
    pointerInside = false;
    scheduleAutoplay();
  });
  carousel.addEventListener("focusin", () => {
    focusInside = true;
    stopAutoplay();
    syncLiveMode();
  });
  carousel.addEventListener("focusout", () => {
    window.setTimeout(() => {
      focusInside = carousel.contains(document.activeElement);
      scheduleAutoplay();
    }, 0);
  });
  document.addEventListener("visibilitychange", scheduleAutoplay);
  reduceMotionQuery.addEventListener("change", scheduleAutoplay);

  scheduleAutoplay();
};

const initMobileNavigation = () => {
  const toggle = document.querySelector("[data-menu-toggle]");
  const menu = document.querySelector("[data-mobile-menu]");
  const backdrop = document.querySelector("[data-menu-overlay]");
  const closeButton = document.querySelector("[data-menu-close]");

  if (!toggle || !menu || !backdrop || !closeButton) return;

  const mobileBreakpoint = window.matchMedia("(max-width: 1034px)");
  const headerInner = toggle.closest(".header-inner");
  const skipLink = document.querySelector(".skip-link");
  const pageMain = document.querySelector("main");
  const pageFooter = document.querySelector("[data-shared-footer]");
  const getFocusableElements = () => menu.querySelectorAll("a[href], button:not([disabled])");
  const setPageInert = (isInert) => {
    if (headerInner) headerInner.inert = isInert;
    if (skipLink) skipLink.inert = isInert;
    if (pageMain) pageMain.inert = isInert;
    if (pageFooter) pageFooter.inert = isInert;
  };

  const closeMenu = (returnFocus = true) => {
    if (menu.hidden) return;

    menu.hidden = true;
    backdrop.hidden = true;
    setPageInert(false);
    toggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("menu-open");

    if (returnFocus) toggle.focus();
  };

  const openMenu = () => {
    menu.hidden = false;
    backdrop.hidden = false;
    setPageInert(true);
    toggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("menu-open");
    closeButton.focus();
  };

  toggle.addEventListener("click", openMenu);
  closeButton.addEventListener("click", () => closeMenu());
  backdrop.addEventListener("click", () => closeMenu());

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMenu());
  });

  document.addEventListener("keydown", (event) => {
    if (menu.hidden) return;

    if (event.key === "Escape") {
      closeMenu();
      return;
    }

    if (event.key !== "Tab") return;

    const focusableElements = getFocusableElements();
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (event.shiftKey && document.activeElement === firstElement) {
      event.preventDefault();
      lastElement.focus();
    } else if (!event.shiftKey && document.activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  });

  mobileBreakpoint.addEventListener("change", (event) => {
    if (!event.matches && !menu.hidden) {
      closeMenu(false);
      document.querySelector(".desktop-navigation a")?.focus();
    }
  });
};

const initNativeAppLinks = () => {
  const mobileDevice =
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    window.matchMedia("(max-width: 1034px)").matches;

  if (!mobileDevice) return;

  document.querySelectorAll("a[data-app-link]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      event.preventDefault();
      let appOpened = false;
      const cleanup = () => {
        window.removeEventListener("blur", markAppOpened);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        window.clearTimeout(fallbackTimer);
      };
      const markAppOpened = () => {
        appOpened = true;
        cleanup();
      };
      const handleVisibilityChange = () => {
        if (document.hidden) markAppOpened();
      };
      const fallbackTimer = window.setTimeout(() => {
        if (!appOpened && !document.hidden) {
          cleanup();
          window.location.href = link.href;
        }
      }, 1200);

      window.addEventListener("blur", markAppOpened, { once: true });
      document.addEventListener("visibilitychange", handleVisibilityChange);

      window.location.href = link.dataset.appLink;
    });
  });
};

document.addEventListener("DOMContentLoaded", () => {
  window.renderSharedLayout();
  renderNavigation();
  initNativeAppLinks();

  const categoryPage = document.body.dataset.categoryPage;
  if (categoryPage) {
    if (!content.categories.some((category) => category.id === categoryPage)) {
      throw new Error(`Categoria de página desconhecida: ${categoryPage}`);
    }
    renderCategoryLookbook(categoryPage);
  } else {
    renderHero();
    renderLookbook(
      content.lookbook,
      requireElement("[data-lookbook-grid]"),
      true,
    );
    initHeroCarousel();
  }

  initLookbookLightbox();
  initMobileNavigation();
});
