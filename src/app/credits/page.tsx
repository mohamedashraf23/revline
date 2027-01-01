import type { Metadata } from "next";

import photos from "./photos.json";

export const metadata: Metadata = { title: "Photo credits — Revline" };

export default function CreditsPage() {
  return (
    <div className="page">
      <h1 className="page-title">Photo credits</h1>
      <p className="credits__note">
        These photos show the type of part, not the exact item. They were resized, and pages may
        crop them.
      </p>
      <ul className="credits">
        {photos.map((photo) => (
          <li key={photo.used}>
            <strong>{photo.used}</strong>:{" "}
            <a href={photo.page} rel="noreferrer">
              {photo.title}
            </a>{" "}
            by {photo.by},{" "}
            {photo.licenseUrl ? (
              <a href={photo.licenseUrl} rel="noreferrer">
                {photo.license}
              </a>
            ) : (
              photo.license
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
