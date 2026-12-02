import { ENV } from "@platform/env";
import type { PortableTextBlockComponent, PortableTextReactComponents } from "@portabletext/react";
import { createImageUrlBuilder } from "@sanity/image-url";
import { cl } from "../cl";
import Image from "next/image";

const renderBlock: PortableTextBlockComponent = ({ children }) => (
  <p className="text-gray-500 py-1">{children}</p>
);

export const portableTextComponents: Partial<PortableTextReactComponents> = {
  block: renderBlock,
  types: {
    image: ({ value, isInline }) => {
      const src = createImageUrlBuilder({
        dataset: ENV.dataset,
        projectId: ENV.projectId,
      }).image(value).url();

      return (
        <div
          className={cl("aspect-h-2 my-2 aspect-w-3 w-full overflow-hidden rounded-lg relative", isInline ? "inline-block" : "block")}
        >
          <Image alt="imag1" width={500}
            height={500} src={src} className="h-full w-full object-cover object-center" />
        </div>

      );
    }
  }
};