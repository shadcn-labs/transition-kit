"use client";

import { Link } from "@tanstack/react-router";
import { useCallback, useRef } from "react";

import { ArrowRightIcon } from "@/components/animated-icons/arrow-right";
import type { ArrowRightIconHandle } from "@/components/animated-icons/arrow-right";
import { ComponentIcon } from "@/components/animated-icons/component";
import type { ComponentIconHandle } from "@/components/animated-icons/component";
import { NEUTRAL_BUTTON } from "@/components/landing/button-styles";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/constants/routes";
import { useFeedback } from "@/hooks/use-feedback";
import { cn } from "@/lib/utils";
import { Button3D } from "@/registry/motion/button-3d";

const GetStartedButton = () => {
  const arrowRightRef = useRef<ArrowRightIconHandle>(null);
  const playClick = useFeedback({ sound: "click" });

  const handleMouseEnter = useCallback(() => {
    arrowRightRef.current?.startAnimation();
  }, []);

  const handleMouseLeave = useCallback(() => {
    arrowRightRef.current?.stopAnimation();
  }, []);

  return (
    <Button3D
      asChild
      onClick={playClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Link
        to="/docs/$"
        viewTransition={{ types: ["nav-forward"] }}
        params={{
          _splat: ROUTES.DOCS_INSTALLATION.slice(ROUTES.DOCS.length + 1),
        }}
      >
        Get Started
        <ArrowRightIcon className="hidden sm:inline" ref={arrowRightRef} />
      </Link>
    </Button3D>
  );
};

const BrowseComponentsButton = () => {
  const componentIconRef = useRef<ComponentIconHandle>(null);

  const handleMouseEnter = useCallback(() => {
    componentIconRef.current?.startAnimation();
  }, []);

  const handleMouseLeave = useCallback(() => {
    componentIconRef.current?.stopAnimation();
  }, []);

  return (
    <Button
      asChild
      variant="secondary"
      sound="click"
      className={cn("px-4", NEUTRAL_BUTTON)}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Link
        to="/docs/$"
        viewTransition={{ types: ["nav-forward"] }}
        params={{
          _splat: ROUTES.DOCS_COMPONENTS.slice(ROUTES.DOCS.length + 1),
        }}
      >
        <ComponentIcon
          className="hidden sm:inline"
          ref={componentIconRef}
          size={22}
        />
        Browse Components
      </Link>
    </Button>
  );
};

export const HomeCtas = ({ className }: { className?: string }) => (
  <div
    className={cn(
      "flex flex-wrap items-center justify-center gap-4",
      className
    )}
  >
    <GetStartedButton />
    <BrowseComponentsButton />
  </div>
);
