
import { useEffect, useRef, useState, useCallback } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";

import CarouselNavButton from "../ui/buttons/CarouselNavButton";
import { cn } from "../../utils/common";
import "./customSwiper.css";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

export { SwiperSlide };

function resolveEl(el) {
  if (!el) return el;
  if (typeof el === "string") return el;
  if (typeof el === "object" && "current" in el) return el.current;
  return el;
}

export default function CustomSwiper({
  children,
  modules = [Navigation, Pagination, Autoplay],
  showNavigation = false,
  showPagination = true,
  prevEl,
  nextEl,
  className = "",
  paginationClassName = "shared-carousel-pagination",
  containerClassName = "",
  onInit,
  onSlideChange,
  onBeforeInit,
  onNavigationStateChange,
  alwaysVisibleNavigation = false,
  ...swiperProps
}) {
  const [swiperInstance, setSwiperInstance] = useState(null);
  const [paginationEl, setPaginationEl] = useState(null);
  const [isBeginning, setIsBeginning] = useState(true);
  const [isEnd, setIsEnd] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);

  const internalPrevRef = useRef(null);
  const internalNextRef = useRef(null);
  const boundNavigationRef = useRef(null);

  const navigationPrevEl = prevEl || internalPrevRef;
  const navigationNextEl = nextEl || internalNextRef;

  const handleNavState = useCallback((swiper) => {
    if (!swiper || swiper.destroyed) return;

    setIsBeginning(Boolean(swiper.isBeginning));
    setIsEnd(Boolean(swiper.isEnd));

    const canOverflow =
      Boolean(swiper.params?.loop) ||
      (Array.isArray(swiper.snapGrid) && swiper.snapGrid.length > 1) ||
      (Array.isArray(swiper.slides) && swiper.slides.length > 1);

    setHasOverflow(Boolean(canOverflow));

    onNavigationStateChange?.(swiper.isBeginning, swiper.isEnd);
  }, [onNavigationStateChange]);

  const handlePrevClick = useCallback(
    (e) => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      if (!swiperInstance || swiperInstance.destroyed) return;
      swiperInstance.slidePrev();
      if (swiperInstance.autoplay && swiperInstance.params?.autoplay?.disableOnInteraction === false) {
        swiperInstance.autoplay.start();
      }
    },
    [swiperInstance],
  );

  const handleNextClick = useCallback(
    (e) => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      if (!swiperInstance || swiperInstance.destroyed) return;
      swiperInstance.slideNext();
      if (swiperInstance.autoplay && swiperInstance.params?.autoplay?.disableOnInteraction === false) {
        swiperInstance.autoplay.start();
      }
    },
    [swiperInstance],
  );

  useEffect(() => {
    if (!swiperInstance || !paginationEl || !showPagination) return;

    swiperInstance.params.pagination.el = paginationEl;
    swiperInstance.params.pagination.clickable = true;

    swiperInstance.pagination?.destroy();
    swiperInstance.pagination?.init();
    swiperInstance.pagination?.render();
    swiperInstance.pagination?.update();
  }, [swiperInstance, paginationEl, showPagination]);

  useEffect(() => {
    if (!swiperInstance) return;

    if (!showNavigation) {
      swiperInstance.navigation?.destroy();
      boundNavigationRef.current = null;
      return;
    }

    const prev = resolveEl(navigationPrevEl);
    const next = resolveEl(navigationNextEl);

    if (!prev || !next) {
      swiperInstance.navigation?.destroy();
      boundNavigationRef.current = null;
      return;
    }

    const boundNavigation = boundNavigationRef.current;
    if (boundNavigation?.prev === prev && boundNavigation?.next === next) {
      swiperInstance.navigation?.update();
      handleNavState(swiperInstance);
      return;
    }

    swiperInstance.navigation?.destroy();
    swiperInstance.params.navigation.prevEl = prev;
    swiperInstance.params.navigation.nextEl = next;
    swiperInstance.navigation?.init();
    swiperInstance.navigation?.update();
    boundNavigationRef.current = { prev, next };

    handleNavState(swiperInstance);
  }, [swiperInstance, showNavigation, navigationPrevEl, navigationNextEl, hasOverflow, handleNavState]);

  useEffect(
    () => () => {
      if (!swiperInstance?.destroyed) {
        swiperInstance?.navigation?.destroy();
      }
      boundNavigationRef.current = null;
    },
    [swiperInstance],
  );

  return (
    <div className={cn("group/carousel relative w-full", containerClassName)}>
      <div className="relative w-full">
        <Swiper
          modules={modules}
          onSwiper={setSwiperInstance}
          onBeforeInit={(swiper) => {
            if (showNavigation) {
              swiper.params.navigation.prevEl = resolveEl(navigationPrevEl);
              swiper.params.navigation.nextEl = resolveEl(navigationNextEl);
            }

            onBeforeInit?.(swiper);
          }}
          onInit={(swiper) => {
            handleNavState(swiper);
            onInit?.(swiper);
          }}
          onSlideChange={(swiper) => {
            handleNavState(swiper);
            onSlideChange?.(swiper);
          }}
          onReachBeginning={handleNavState}
          onReachEnd={handleNavState}
          onFromEdge={handleNavState}
          onUpdate={handleNavState}
          navigation={showNavigation ? {} : false}
          pagination={showPagination ? { clickable: true } : false}
          className={cn("w-full", className)}
          {...swiperProps}
        >
          {children}
        </Swiper>

        {showNavigation && (hasOverflow || alwaysVisibleNavigation) && !prevEl && !nextEl && (
          <>
            <CarouselNavButton
              ref={internalPrevRef}
              direction="prev"
              disabled={!alwaysVisibleNavigation && !swiperProps.loop && isBeginning}
              onClick={handlePrevClick}
              className={cn(
                "absolute left-3 top-1/2 z-30 -translate-y-1/2",
                !alwaysVisibleNavigation &&
                  !swiperProps.loop &&
                  isBeginning &&
                  "opacity-0 pointer-events-none",
              )}
            />

            <CarouselNavButton
              ref={internalNextRef}
              direction="next"
              disabled={!alwaysVisibleNavigation && !swiperProps.loop && isEnd}
              onClick={handleNextClick}
              className={cn(
                "absolute right-3 top-1/2 z-30 -translate-y-1/2",
                !alwaysVisibleNavigation &&
                  !swiperProps.loop &&
                  isEnd &&
                  "opacity-0 pointer-events-none",
              )}
            />
          </>
        )}
      </div>

      {showPagination && (
        <div
          ref={setPaginationEl}
          className={cn(
            "mt-4 flex w-full justify-center gap-1",
            paginationClassName,
          )}
        />
      )}
    </div>
  );
}
