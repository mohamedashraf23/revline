"use client";

import { useState } from "react";

import * as admin from "@/lib/admin-api";
import { getCategories, getModelsForMake, getVehicleOptions } from "@/lib/api";
import type { VehicleModel } from "@/lib/types";

import { Feedback, useAction, useLoad } from "./shared";

type Fitment = admin.FitmentInput & { label: string };

const fitmentLabel = (make: string, model: string | null, from: number, to: number) =>
  `${make} ${model ?? "(all models)"}, ${from}–${to}`;

/** The API describes fitment by name but takes slugs, so look the slugs up. */
async function fitmentsOf(product: admin.ManagedProduct): Promise<Fitment[]> {
  const { makes } = await getVehicleOptions();
  const slugOf = new Map(makes.map((make) => [make.name, make.slug]));
  const named = [...new Set(product.fitment_ranges.map((range) => range.make))];
  const models = new Map(
    await Promise.all(
      named.map(async (name) => {
        const slug = slugOf.get(name);
        return [name, slug ? await getModelsForMake(slug) : []] as const;
      }),
    ),
  );
  return product.fitment_ranges.map((range) => {
    const makeSlug = slugOf.get(range.make);
    const model = models.get(range.make)?.find((candidate) => candidate.name === range.model);
    if (!makeSlug || (range.model && !model)) {
      throw new Error(`${range.make} ${range.model ?? ""} is no longer in the vehicle list`);
    }
    return {
      make_slug: makeSlug,
      model_slug: model?.slug ?? null,
      year_min: range.year_min,
      year_max: range.year_max,
      note: range.note,
      label: fitmentLabel(range.make, range.model, range.year_min, range.year_max),
    };
  });
}

function FitmentPicker({ onAdd }: { onAdd: (fitment: Fitment) => void }) {
  const { data: options, error } = useLoad(getVehicleOptions);
  const [make, setMake] = useState("");
  const [models, setModels] = useState<VehicleModel[]>([]);
  const [model, setModel] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  async function pickMake(slug: string) {
    setMake(slug);
    setModel("");
    setModels([]);
    if (!slug) return;
    try {
      setModels(await getModelsForMake(slug));
    } catch (err) {
      setProblem(err instanceof Error ? err.message : "Could not load models");
    }
  }

  function add() {
    const [min, max] = [Number(from), Number(to)];
    if (!make || !(min >= 1950) || !(max <= 2100) || min > max) {
      setProblem("Choose a make, and a first year no later than the last.");
      return;
    }
    setProblem(null);
    const makeName = options?.makes.find((row) => row.slug === make)?.name ?? make;
    const modelName = models.find((row) => row.slug === model)?.name ?? null;
    onAdd({
      make_slug: make,
      model_slug: model || null,
      year_min: min,
      year_max: max,
      note: null,
      label: fitmentLabel(makeName, modelName, min, max),
    });
    setModel("");
  }

  return (
    <div>
      <Feedback error={problem ?? error} />
      <div className="admin-row">
        <select
          className="field field--sm"
          aria-label="Make"
          value={make}
          onChange={(event) => pickMake(event.target.value)}
        >
          <option value="">Make</option>
          {options?.makes.map((row) => (
            <option key={row.slug} value={row.slug}>
              {row.name}
            </option>
          ))}
        </select>
        <select
          className="field field--sm"
          aria-label="Model"
          value={model}
          onChange={(event) => {
            setModel(event.target.value);
            const picked = models.find((row) => row.slug === event.target.value);
            if (!picked) return;
            setFrom(String(picked.year_start));
            setTo(String(picked.year_end));
          }}
        >
          <option value="">All models</option>
          {models.map((row) => (
            <option key={row.slug} value={row.slug}>
              {row.name}
            </option>
          ))}
        </select>
        <input
          className="field field--sm"
          type="number"
          aria-label="First year"
          placeholder="From"
          value={from}
          onChange={(event) => setFrom(event.target.value)}
        />
        <input
          className="field field--sm"
          type="number"
          aria-label="Last year"
          placeholder="To"
          value={to}
          onChange={(event) => setTo(event.target.value)}
        />
        <button type="button" className="btn btn--ghost btn--sm" onClick={add}>
          Add vehicle
        </button>
      </div>
    </div>
  );
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** What the form shows when it opens, used to send only what was changed. */
function startingValues(product?: admin.ManagedProduct): Omit<admin.ProductInput, "fitments"> {
  const listPrice = product?.compare_at_price ?? product?.price ?? 0;
  return {
    name: product?.name ?? "",
    brand: product?.brand ?? "",
    category_id: product?.category ?? "",
    type: product?.type ?? "OEM",
    description: product?.description ?? "",
    price: listPrice,
    discount_percent: product && listPrice ? round2(100 * (1 - product.price / listPrice)) : 0,
    stock_quantity: product?.stock_quantity ?? 0,
    tags: product?.tags ?? [],
    images: product?.images ?? [],
    warranty: product?.warranty ?? "",
    weight_grams: product?.weight_grams ?? 0,
    universal_fit: product?.universal_fit ?? false,
    fitment_note: product?.fitment_note ?? "",
  };
}

export function ProductForm({
  product,
  onClose,
}: {
  product?: admin.ManagedProduct;
  onClose: (saved: boolean) => void;
}) {
  const [initial] = useState(() => startingValues(product));
  const categories = useLoad(getCategories);
  const [images, setImages] = useState(initial.images);
  const [universal, setUniversal] = useState(initial.universal_fit);
  // Null until edited, so an untouched list is never sent back.
  const [fitments, setFitments] = useState<Fitment[] | null>(product ? null : []);
  const action = useAction();
  const upload = useAction();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    const values: typeof initial = {
      name: text("name"),
      brand: text("brand"),
      category_id: text("category_id"),
      type: text("type") as "OEM" | "Performance",
      description: text("description"),
      price: Number(text("price")),
      discount_percent: Number(text("discount_percent")),
      stock_quantity: Number(text("stock_quantity")),
      tags: text("tags")
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      images,
      warranty: text("warranty"),
      weight_grams: Number(text("weight_grams")),
      universal_fit: universal,
      fitment_note: text("fitment_note"),
    };
    const vehicles = fitments?.map(({ label: _label, ...fitment }) => fitment);

    const saved = await action.run(() => {
      if (!product) return admin.createProduct({ ...values, fitments: vehicles ?? [] });
      const changes: Partial<admin.ProductInput> = Object.fromEntries(
        Object.entries(values).filter(
          ([key, value]) =>
            JSON.stringify(value) !== JSON.stringify(initial[key as keyof typeof initial]),
        ),
      );
      if (vehicles) changes.fitments = vehicles;
      return admin.updateProduct(product.id, changes);
    }, "Saved.");
    if (saved) onClose(true);
  }

  async function addImages(input: HTMLInputElement) {
    const files = [...(input.files ?? [])].slice(0, 10 - images.length);
    await upload.run(async () => {
      for (const file of files) {
        const { url } = await admin.uploadImage(file);
        setImages((current) => [...current, url]);
      }
    }, "Uploaded.");
    input.value = "";
  }

  const shown =
    fitments?.map((fitment) => fitment.label) ??
    product?.fitment_ranges.map((range) =>
      fitmentLabel(range.make, range.model, range.year_min, range.year_max),
    ) ??
    [];

  return (
    <>
      <h1 className="page-title">{product ? `Edit ${product.name}` : "Add product"}</h1>
      <form className="orders admin-form" onSubmit={submit}>
        <label className="field-group admin-form__wide">
          <span className="field-label">Name</span>
          <input
            className="field"
            name="name"
            defaultValue={initial.name}
            minLength={2}
            maxLength={200}
            required
          />
        </label>
        <label className="field-group">
          <span className="field-label">Brand</span>
          <input
            className="field"
            name="brand"
            defaultValue={initial.brand}
            maxLength={80}
            required
          />
        </label>
        <label className="field-group">
          <span className="field-label">Category</span>
          <select
            // Remounts once the options exist, so the saved one is selected.
            key={categories.data ? "ready" : "loading"}
            className="field"
            name="category_id"
            defaultValue={initial.category_id}
            required
          >
            <option value="">Choose a category</option>
            {categories.data?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field-group admin-form__wide">
          <span className="field-label">Description</span>
          <textarea
            className="field"
            name="description"
            rows={5}
            defaultValue={initial.description}
            maxLength={10000}
            required
          />
        </label>
        <label className="field-group">
          <span className="field-label">Price before discount ($)</span>
          <input
            className="field"
            type="number"
            name="price"
            min="0.01"
            step="0.01"
            defaultValue={product ? initial.price : ""}
            required
          />
        </label>
        <label className="field-group">
          <span className="field-label">Discount (%)</span>
          <input
            className="field"
            type="number"
            name="discount_percent"
            min="0"
            max="90"
            step="0.01"
            defaultValue={initial.discount_percent}
            required
          />
        </label>
        <label className="field-group">
          <span className="field-label">Stock</span>
          <input
            className="field"
            type="number"
            name="stock_quantity"
            min="0"
            step="1"
            defaultValue={product ? initial.stock_quantity : ""}
            required
          />
        </label>
        <label className="field-group">
          <span className="field-label">Type</span>
          <select className="field" name="type" defaultValue={initial.type}>
            <option>OEM</option>
            <option>Performance</option>
          </select>
        </label>
        <label className="field-group">
          <span className="field-label">Warranty</span>
          <input
            className="field"
            name="warranty"
            defaultValue={initial.warranty}
            maxLength={120}
          />
        </label>
        <label className="field-group">
          <span className="field-label">Weight (grams)</span>
          <input
            className="field"
            type="number"
            name="weight_grams"
            min="0"
            step="1"
            defaultValue={initial.weight_grams}
            required
          />
        </label>
        <label className="field-group admin-form__wide">
          <span className="field-label">Tags, separated by commas</span>
          <input className="field" name="tags" defaultValue={initial.tags.join(", ")} />
        </label>

        <div className="field-group admin-form__wide">
          <span className="field-label">Images</span>
          <Feedback error={upload.error} />
          <div className="admin-images">
            {images.map((url) => (
              <div key={url}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" />
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setImages(images.filter((image) => image !== url))}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          {images.length < 10 && (
            <input
              className="field"
              type="file"
              aria-label="Add images"
              accept="image/png,image/jpeg,image/webp"
              multiple
              disabled={upload.busy}
              onChange={(event) => addImages(event.currentTarget)}
            />
          )}
        </div>

        <div className="field-group admin-form__wide">
          <span className="field-label">Fitment</span>
          <label className="admin-row">
            <input
              type="checkbox"
              checked={universal}
              onChange={(event) => setUniversal(event.target.checked)}
            />
            Fits every vehicle
          </label>
          {!universal && (
            <>
              {shown.length === 0 && (
                <span className="field-hint">
                  No vehicles yet, so shoppers will be told it does not fit theirs.
                </span>
              )}
              <ul className="admin-list">
                {shown.map((label, index) => (
                  <li key={`${label}-${index}`} className="admin-row">
                    <span className="admin-row__main">{label}</span>
                    {fitments && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => setFitments(fitments.filter((_, i) => i !== index))}
                      >
                        Remove
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {fitments ? (
                <FitmentPicker onAdd={(fitment) => setFitments([...fitments, fitment])} />
              ) : (
                product && (
                  <div>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      disabled={action.busy}
                      onClick={() =>
                        action.run(async () => setFitments(await fitmentsOf(product)), "")
                      }
                    >
                      Edit vehicles
                    </button>
                  </div>
                )
              )}
            </>
          )}
        </div>
        <label className="field-group admin-form__wide">
          <span className="field-label">Fitment note</span>
          <input
            className="field"
            name="fitment_note"
            defaultValue={initial.fitment_note}
            maxLength={1000}
          />
        </label>

        <Feedback error={action.error ?? categories.error} />
        <div className="admin-row admin-form__wide">
          <button type="submit" className="btn btn--sm" disabled={action.busy || upload.busy}>
            {action.busy ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => onClose(false)}>
            Cancel
          </button>
        </div>
      </form>
    </>
  );
}
