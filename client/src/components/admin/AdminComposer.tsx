"use client";

import Segmented from "@/components/admin/Segmented";
import Select from "@/components/admin/Select";
import Switch from "@/components/admin/Switch";
import { Button, PageHeader } from "@/components/admin/ui";
import { field, label } from "@/components/admin/field";
import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  Loader2,
  Globe,
  EyeOff,
  Plus,
  Trash2,
  ImagePlus,
} from "lucide-react";
import {
  createArticle,
  updateArticle,
  uploadImage,
  fetchStaff,
  fetchCategories,
} from "@/lib/api";

import ImageCropperModal from "@/components/ui/ImageCropperModal";

const RichTextEditor = dynamic(() => import("@/components/ui/RichTextEditor"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-80 bg-fill rounded-2xl skeleton-pulse flex items-center justify-center text-sm text-fg2">
      Loading the editor
    </div>
  ),
});

const AD_ZONES = [
  "Global (Anywhere)",
  "Top Leaderboard",
  "Homepage Hero",
  "Home Feed Inject",
  "Sidebar Banner",
  "Article Inline",
  "Shorts Vertical Feed",
  "Full Coverage Pop-up",
];

interface AdminComposerProps {
  initialData: any;
  editingId: string | null;
  defaultMode: "news" | "shorts" | "ad" | "obituary";
  initialShortUrl: string;
  onCancel: () => void;
  onSuccess: (message: string) => void;
  onUnsaved?: (on: boolean) => void;
}

interface MediaItem {
  file: File | null;
  url: string;
  credit: string;
  caption?: string;
}

export default function AdminComposer({
  initialData,
  editingId,
  defaultMode,
  initialShortUrl,
  onCancel,
  onSuccess,
  onUnsaved,
}: AdminComposerProps) {
  const [formData, setFormData] = useState(initialData);
  const [editorMode, setEditorMode] = useState<
    "news" | "shorts" | "ad" | "obituary"
  >(defaultMode);
  const [shortUrl, setShortUrl] = useState(initialShortUrl);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [dynamicCategories, setDynamicCategories] = useState<string[]>([]);

  const [mediaList, setMediaList] = useState<MediaItem[]>([
    { file: null, url: "", credit: "" },
  ]);

  const [creditFiles, setCreditFiles] = useState<{
    reporter: File | null;
    photographer: File | null;
  }>({
    reporter: null,
    photographer: null,
  });

  const [croppingImage, setCroppingImage] = useState<{
    src: string;
    index: number;
  } | null>(null);

  // ⚡ MASTER DIRECTORY STATES
  const [staffDirectory, setStaffDirectory] = useState<{
    reporters: any[];
    photographers: any[];
  }>({ reporters: [], photographers: [] });
  const [isCustomReporter, setIsCustomReporter] = useState(false);
  const [isCustomPhotographer, setIsCustomPhotographer] = useState(false);

  // ⚡ COMBINED INITIALIZATION & HYDRATION EFFECT
  // This completely eliminates race conditions by validating custom names immediately after the fetch resolves.
  useEffect(() => {
    // 1. Normalize the incoming article data immediately
    const normalizedCredits = {
      reporter: {
        name:
          initialData?.credits?.reporter?.name || initialData?.reportedBy || "",
        avatarUrl: initialData?.credits?.reporter?.avatarUrl || "",
      },
      photographer: {
        name:
          initialData?.credits?.photographer?.name ||
          initialData?.photographedBy ||
          "",
        avatarUrl: initialData?.credits?.photographer?.avatarUrl || "",
      },
    };

    // 2. Set all local form state
    setFormData({
      ...initialData,
      credits: normalizedCredits,
    });
    setEditorMode(defaultMode);
    setShortUrl(initialShortUrl);

    // 3. Set Media
    const existingImages =
      initialData?.media?.filter((m: any) => m.type === "image") || [];
    if (existingImages.length > 0) {
      setMediaList(
        existingImages.map((img: any) => ({
          file: null,
          url: img.url,
          credit: img.credit || "",
          caption: img.caption || "",
        })),
      );
    } else {
      setMediaList([{ file: null, url: "", credit: "" }]);
    }

    // 4. Fetch the staff directory, THEN cross-reference the normalized data synchronously
    fetchStaff()
      .then((data) => {
        const reporters = data.filter((s: any) => s.role === "Reporter");
        const photographers = data.filter(
          (s: any) => s.role === "Photographer",
        );

        setStaffDirectory({ reporters, photographers });

        // If a name exists in the legacy data but IS NOT in the database, snap the custom input open!
        if (
          normalizedCredits.reporter.name &&
          !reporters.some(
            (s: any) => s.name === normalizedCredits.reporter.name,
          )
        ) {
          setIsCustomReporter(true);
        }
        if (
          normalizedCredits.photographer.name &&
          !photographers.some(
            (s: any) => s.name === normalizedCredits.photographer.name,
          )
        ) {
          setIsCustomPhotographer(true);
        }
      })
      .catch((err) => console.error("Failed to load staff", err));
  }, [initialData, defaultMode, initialShortUrl]);

  // ⚡ LIVE REGION DATA STATE
  const [regionData, setRegionData] = useState<any[]>([]);

  // ⚡ DYNAMIC CATEGORIES FETCH (MUST BE ITS OWN TOP-LEVEL EFFECT)
  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await fetchCategories();
        if (data && Array.isArray(data)) {
          // Sort by order just like in CategoryManager, then extract only the names
          const sortedNames = data
            .sort((a: any, b: any) => a.order - b.order)
            .map((cat: any) => cat.name);
          setDynamicCategories(sortedNames);
        }
      } catch (error) {
        console.error("Composer category fetch failed:", error);
        // Fallback in case of database error
        setDynamicCategories(["News", "Local"]);
      }
    };
    loadCategories();
  }, []);

  // ⚡ FETCH REGIONS ON LOAD (BULLETPROOF VERSION)
  useEffect(() => {
    const fetchRegions = async () => {
      try {
        let baseUrl =
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
        baseUrl = baseUrl.replace(/\/api\/?$/, "").replace(/\/$/, "");
        const res = await fetch(`${baseUrl}/api/regions`);
        if (!res.ok) throw new Error("Failed to fetch regions");
        const data = await res.json();
        if (data && Array.isArray(data)) {
          setRegionData(data);
        }
      } catch (error) {
        console.error("Composer region fetch bypassed safely:", error);
        setRegionData([
          {
            state: "Kerala",
            districts: [{ name: "Thrissur", locals: ["Irinjalakuda"] }],
          },
        ]);
      }
    };
    fetchRegions();
  }, []);

  useEffect(() => {
    const normalizedCredits = {
      reporter: {
        name:
          initialData?.credits?.reporter?.name || initialData?.reportedBy || "",
        avatarUrl: initialData?.credits?.reporter?.avatarUrl || "",
      },
      photographer: {
        name:
          initialData?.credits?.photographer?.name ||
          initialData?.photographedBy ||
          "",
        avatarUrl: initialData?.credits?.photographer?.avatarUrl || "",
      },
    };

    setFormData({
      ...initialData,
      credits: normalizedCredits,
    });

    setEditorMode(defaultMode);
    setShortUrl(initialShortUrl);

    const existingImages =
      initialData?.media?.filter((m: any) => m.type === "image") || [];
    if (existingImages.length > 0) {
      setMediaList(
        existingImages.map((img: any) => ({
          file: null,
          url: img.url,
          credit: img.credit || "",
          caption: img.caption || "",
        })),
      );
    } else {
      setMediaList([{ file: null, url: "", credit: "" }]);
    }
  }, [initialData, defaultMode, initialShortUrl]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    const finalValue = type === "checkbox" ? checked : value;

    if (name.startsWith("location.")) {
      const child = name.split(".")[1];
      setFormData((prev: any) => ({
        ...prev,
        location: { ...prev.location, [child]: finalValue },
      }));
    } else if (name.startsWith("credits.")) {
      const parts = name.split(".");
      const role = parts[1];
      const field = parts[2];
      setFormData((prev: any) => ({
        ...prev,
        credits: {
          ...prev.credits,
          [role]: { ...prev.credits?.[role], [field]: finalValue },
        },
      }));
    } else {
      setFormData((prev: any) => ({ ...prev, [name]: finalValue }));
    }
    setError("");
  };

  const handleMediaChange = (
    index: number,
    field: keyof MediaItem,
    value: any,
  ) => {
    const newList = [...mediaList];
    newList[index] = { ...newList[index], [field]: value };
    setMediaList(newList);
  };

  const openCropper = (index: number, file?: File) => {
    if (!file?.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setCroppingImage({ src: reader.result as string, index });
    reader.readAsDataURL(file);
  };

  const addMediaSlot = () =>
    setMediaList([...mediaList, { file: null, url: "", credit: "" }]);
  const removeMediaSlot = (index: number) =>
    setMediaList(mediaList.filter((_, i) => i !== index));

  const handleKeyPointChange = (index: number, value: string) => {
    const updatedPoints = [...(formData.keyPoints || [])];
    updatedPoints[index] = value;
    setFormData({ ...formData, keyPoints: updatedPoints });
  };

  const addKeyPoint = () => {
    setFormData({
      ...formData,
      keyPoints: [...(formData.keyPoints || []), ""],
    });
  };

  const removeKeyPoint = (index: number) => {
    const updatedPoints = (formData.keyPoints || []).filter(
      (_: any, i: number) => i !== index,
    );
    setFormData({ ...formData, keyPoints: updatedPoints });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      let articlePayload: any = { ...formData };

      // ⚡ ADD THIS CLEANUP: Remove any empty key points before sending to DB
      if (articlePayload.keyPoints) {
        articlePayload.keyPoints = articlePayload.keyPoints.filter(
          (p: string) => p.trim() !== "",
        );
      }

      let finalMedia: { type: string; url: string; credit?: string; caption?: string }[] = [];
      let finalCredits = { ...articlePayload.credits };

      if (creditFiles.reporter) {
        const reporterUrl = await uploadImage(
          creditFiles.reporter,
          `${formData.headline}-reporter`,
        );
        finalCredits.reporter.avatarUrl = reporterUrl;
      }
      if (creditFiles.photographer) {
        const photographerUrl = await uploadImage(
          creditFiles.photographer,
          `${formData.headline}-photog`,
        );
        finalCredits.photographer.avatarUrl = photographerUrl;
      }

      if (!finalCredits.reporter?.name) delete finalCredits.reporter;
      if (!finalCredits.photographer?.name) delete finalCredits.photographer;
      articlePayload.credits = finalCredits;

      if (editorMode === "shorts") {
        const youtubeId = shortUrl.split("/").pop()?.split("?")[0];
        if (!youtubeId) throw new Error("Invalid YouTube Shorts URL");

        articlePayload = {
          ...articlePayload,
          body: "YouTube Short",
          category: "Shorts",
          location: {
            ...(articlePayload.location || {}),
            ward: "All Places",
          },
          // ⚡ THE FIX: Reconstruct the full URL using the clean ID!
          media: [
            {
              type: "youtube-short",
              url: `https://www.youtube.com/shorts/${youtubeId}`,
            },
          ],
        };
      } else if (editorMode === "ad") {
        if (shortUrl) {
          const youtubeId = shortUrl.split("/").pop()?.split("?")[0];
          if (youtubeId)
            finalMedia.push({ type: "youtube-short", url: `https://www.youtube.com/shorts/${youtubeId}` });
        } else if (mediaList[0]?.file) {
          const imageUrl = await uploadImage(
            mediaList[0].file,
            formData.headline,
          );
          finalMedia.push({
            type: "image",
            url: imageUrl,
            credit: mediaList[0].credit,
          });
        } else if (mediaList[0]?.url) {
          finalMedia.push({
            type: "image",
            url: mediaList[0].url,
            credit: mediaList[0].credit,
          });
        }

        articlePayload = {
          ...articlePayload,
          body: "Sponsored Advertisement",
          category: "Advertisement",
          location: {
            ward: "All Places",
            landmark: formData.location.landmark || "Global (Anywhere)",
          },
          media: finalMedia,
        };
      } else {
        for (const item of mediaList) {
          if (item.file) {
            const imageUrl = await uploadImage(item.file, formData.headline);
            finalMedia.push({
              type: "image",
              url: imageUrl,
              credit: item.credit,
              caption: item.caption?.trim() || "",
            });
          } else if (item.url) {
            finalMedia.push({
              type: "image",
              url: item.url,
              credit: item.credit,
              caption: item.caption?.trim() || "",
            });
          }
        }
        articlePayload.media = finalMedia;
      }

      if (editingId) {
        await updateArticle(editingId, articlePayload);
      } else {
        await createArticle(articlePayload);
      }

      onSuccess(
        formData.status === "draft" ? "Draft saved" : editingId ? "Changes are live" : editorMode === "ad" ? "Ad is live" : "Published to the live feed",
      );
    } catch (err: any) {
      setError(
        err.message || "Failed to save content",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Tells the dashboard when there is something to lose
  const snapshot = JSON.stringify([formData, shortUrl, mediaList.map((m) => [m.url, m.caption || "", m.file?.name])]);
  const [clean, setClean] = useState<string | null>(null);
  const newest = useRef(snapshot);
  newest.current = snapshot;
  useEffect(() => {
    const timer = setTimeout(() => setClean(newest.current), 60); // once the form has filled itself in
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (clean !== null) onUnsaved?.(snapshot !== clean);
  }, [snapshot, clean, onUnsaved]);

  const setField = (name: string, value: any) =>
    handleChange({ target: { name, value, type: "text" } } as any);

  const setCredit = (role: "reporter" | "photographer", credit: any) => {
    setFormData((prev: any) => ({
      ...prev,
      credits: { ...prev.credits, [role]: { ...prev.credits?.[role], ...credit } },
    }));
  };

  const isDraft = formData.status === "draft";
  const isStory = editorMode === "news" || editorMode === "obituary";
  const publishLabel = isDraft
    ? editingId ? "Update Draft" : "Save as Draft"
    : editingId ? "Update Live Content" : "Publish to Live Feed";

  return (
    <div className="view-in max-w-4xl mx-auto">
      <PageHeader
        inline
        title={`${editingId ? "Edit" : editorMode === "ad" ? "Add" : "Compose"} ${editorMode === "ad" ? "Ad" : editorMode === "obituary" ? "Obituary" : editorMode === "shorts" ? "Short" : "Story"}`}
        note={editorMode === "ad" ? "Choose a slot, add the link and the picture." : "Draft, format, and publish to your feeds."}
      >
        <Button onClick={onCancel}>Cancel</Button>
      </PageHeader>

      <div className="bg-tile border border-line rounded-2xl">
        <form onSubmit={handleSubmit}>
          <div className="space-y-6 p-4 sm:p-8">
            <div className="space-y-3">
              {!editingId && defaultMode !== "ad" && defaultMode !== "obituary" && (
                <Segmented
                  label="Type of post"
                  className="w-full [&>button]:!flex-1"
                  value={editorMode === "shorts" ? "shorts" : "news"}
                  onChange={(mode) => setEditorMode(mode)}
                  options={[{ value: "news", label: "Written Article" }, { value: "shorts", label: "YouTube Short" }]}
                />
              )}
              <Segmented
                label="Status"
                className="w-full sm:w-max"
                value={isDraft ? "draft" : "published"}
                onChange={(status) => setFormData({ ...formData, status })}
                options={[
                  { value: "published", label: "Published", icon: <Globe className="w-4 h-4" /> },
                  { value: "draft", label: "Draft", icon: <EyeOff className="w-4 h-4" /> },
                ]}
              />
            </div>

            <div>
              <label htmlFor="c-headline" className={label}>
                {editorMode === "shorts"
                  ? "Short Title"
                  : editorMode === "ad"
                    ? "Ad Title / Campaign Name"
                    : editorMode === "obituary"
                      ? "Name of Deceased"
                      : "Headline"}
              </label>
              <input
                id="c-headline"
                type="text"
                name="headline"
                required
                value={formData.headline}
                onChange={handleChange}
                className={`${field} !h-14 !text-lg font-semibold placeholder:font-normal`}
                placeholder={
                  editorMode === "shorts"
                    ? "Catchy video title"
                    : editorMode === "ad"
                      ? "Summer sale promo"
                      : editorMode === "obituary"
                        ? "John Doe (85), beloved father"
                        : "What happened?"
                }
              />
            </div>

            {editorMode === "shorts" && (
              <div>
                <label htmlFor="c-short" className={label}>YouTube Shorts Link</label>
                <input
                  id="c-short"
                  type="url"
                  required
                  value={shortUrl}
                  onChange={(e) => setShortUrl(e.target.value)}
                  className={field}
                  placeholder="https://www.youtube.com/shorts/..."
                />
              </div>
            )}

            {editorMode === "ad" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-6">
                <div>
                  <label htmlFor="c-link" className={label}>Target Redirect Link (CTA)</label>
                  <input
                    id="c-link"
                    type="url"
                    required
                    name="externalLink"
                    value={formData.externalLink || ""}
                    onChange={handleChange}
                    className={field}
                    placeholder="https://your-sponsor-website.com"
                  />
                </div>
                <div>
                  <span className={label}>Placement Zone</span>
                  <Select
                    label="Placement Zone"
                    placeholder="Choose a zone"
                    value={formData.location.landmark || ""}
                    onChange={(v) => setField("location.landmark", v)}
                    options={AD_ZONES.map((zone) => ({ value: zone, label: zone }))}
                  />
                </div>
                <div>
                  <label htmlFor="c-video" className={label}>Video Ad (YouTube Link)</label>
                  <input
                    id="c-video"
                    type="url"
                    value={shortUrl}
                    onChange={(e) => setShortUrl(e.target.value)}
                    className={field}
                    placeholder="https://youtube.com/shorts/... (optional)"
                  />
                </div>
                <div>
                  <span className={label}>Or Poster Ad (Image)</span>
                  <PhotoPicker media={mediaList[0]} name="poster" onFile={(f) => openCropper(0, f)} />
                </div>
              </div>
            )}

            {isStory && (
              <>
                <section className="border-t border-line pt-6">
                  <h2 className="mb-4 text-lg font-bold text-fg">Article Credits</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-6">
                    <CreditPicker
                      label={editorMode === "obituary" ? "Submitted By / Family Contact" : "Reporter Name"}
                      people={staffDirectory.reporters}
                      credit={formData.credits?.reporter}
                      custom={isCustomReporter}
                      setCustom={setIsCustomReporter}
                      onChange={(c) => setCredit("reporter", c)}
                    />
                    <CreditPicker
                      label="Lead Photographer Name"
                      people={staffDirectory.photographers}
                      credit={formData.credits?.photographer}
                      custom={isCustomPhotographer}
                      setCustom={setIsCustomPhotographer}
                      onChange={(c) => setCredit("photographer", c)}
                    />
                  </div>
                </section>

                <section className="border-t border-line pt-6">
                  <h2 className="mb-4 text-lg font-bold text-fg">Article Body</h2>
                  <RichTextEditor
                    value={formData.body}
                    onChange={(content: string) =>
                      setFormData((prev: any) => ({ ...prev, body: content }))
                    }
                    placeholder="Write the full story here"
                  />
                </section>

                {editorMode === "news" && (
                  <section className="border-t border-line pt-6">
                    <h2 className="text-lg font-bold text-fg">Key Takeaways</h2>
                    <p className="mt-0.5 mb-4 text-sm text-fg2">
                      Short points shown at the top of the story.
                    </p>
                    <div className="space-y-3">
                      {(formData.keyPoints || []).map((point: string, index: number) => (
                        <div key={index} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={point}
                            aria-label={`Takeaway ${index + 1}`}
                            onChange={(e) => handleKeyPointChange(index, e.target.value)}
                            className={`${field} flex-1`}
                            placeholder="The protest enters its fifth day"
                          />
                          <button
                            type="button"
                            aria-label={`Remove takeaway ${index + 1}`}
                            onClick={() => removeKeyPoint(index)}
                            className="grid h-12 w-11 shrink-0 place-items-center rounded-xl text-fg2 transition-colors hover:bg-brand/10 hover:text-accent"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      ))}
                    </div>
                    <AddButton onClick={addKeyPoint}>Add Bullet Point</AddButton>
                  </section>
                )}

                <section className="border-t border-line pt-6">
                  <h2 className="mb-4 text-lg font-bold text-fg">Media Attachments</h2>
                  <div className="space-y-4">
                    {mediaList.map((media, index) => (
                      <div key={index} className="space-y-3">
                        <PhotoPicker
                          media={media}
                          name={`photo ${index + 1}`}
                          onFile={(f) => openCropper(index, f)}
                          onRemove={mediaList.length > 1 ? () => removeMediaSlot(index) : undefined}
                        />
                        {editorMode === "news" && (media.url || media.file) && (
                          <input
                            type="text"
                            maxLength={200}
                            value={media.caption || ""}
                            onChange={(e) => handleMediaChange(index, "caption", e.target.value)}
                            aria-label={`Caption for photo ${index + 1}`}
                            placeholder="Caption: who or what is in this photo (optional)"
                            className={field}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                  <AddButton onClick={addMediaSlot}>Add Another Photo</AddButton>
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-6 border-t border-line pt-6">
                  <div>
                    <span className={label}>Category</span>
                    <Select
                      label="Category"
                      placeholder="Choose a category"
                      value={formData.category || ""}
                      onChange={(v) => setField("category", v)}
                      disabled={editorMode === "obituary"}
                      options={dynamicCategories.map((cat) => ({ value: cat, label: cat }))}
                    />
                  </div>
                  <div>
                    <span className={label}>Ward / Target Region</span>
                    <Select
                      label="Ward / Target Region"
                      placeholder="Choose a place"
                      value={formData.location.ward || ""}
                      onChange={(v) => setField("location.ward", v)}
                      options={[
                        { value: "", label: "No place" },
                        ...regionData.flatMap((s) =>
                          (s.districts || []).flatMap((d: any) =>
                            (d.locals || []).map((l: string) => ({ value: l, label: l, group: `${d.name} District` })),
                          ),
                        ),
                      ]}
                    />
                  </div>
                  <div>
                    <label htmlFor="c-landmark" className={label}>Landmark</label>
                    <input
                      id="c-landmark"
                      type="text"
                      name="location.landmark"
                      value={formData.location.landmark}
                      onChange={handleChange}
                      className={field}
                      placeholder="Vadakkunnathan"
                    />
                  </div>
                </section>

                <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line">
                  <Switch
                    title="Mark as Breaking News"
                    note="Puts this story in the home page slider"
                    checked={!!formData.isBreaking}
                    onChange={(on) => setFormData((prev: any) => ({ ...prev, isBreaking: on }))}
                  />
                  <Switch
                    title="Pin to News Ticker"
                    note="Adds the headline to the moving strip at the top"
                    checked={!!formData.isTicker}
                    onChange={(on) => setFormData((prev: any) => ({ ...prev, isTicker: on }))}
                  />
                </div>
              </>
            )}
          </div>

          {/* Stays in reach at the bottom of the screen while writing */}
          <div className="sticky bottom-0 z-30 rounded-b-2xl border-t border-line bg-tile p-4 sm:px-8">
            {error && (
              <div role="alert" className="nudge mb-3 flex items-start gap-2 rounded-xl bg-brand/10 p-3 text-sm font-semibold text-accent">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-base font-semibold transition duration-[120ms] active:scale-[0.99] disabled:cursor-wait disabled:opacity-60 ${
                isDraft ? "bg-fg text-tile hover:opacity-90" : "bg-brand text-white hover:bg-brand-deep"
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Saving
                </>
              ) : (
                publishLabel
              )}
            </button>
          </div>
        </form>
      </div>

      {croppingImage && (
        <ImageCropperModal
          imageSrc={croppingImage.src}
          onCropDone={(croppedFile) => {
            handleMediaChange(croppingImage.index, "file", croppedFile);
            setCroppingImage(null);
          }}
          onCancel={() => setCroppingImage(null)}
        />
      )}
    </div>
  );
}

function AddButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <Button onClick={onClick} className="mt-4" icon={<Plus className="w-4 h-4 text-accent" />}>{children}</Button>;
}

function CreditPicker({ label: title, people, credit, custom, setCustom, onChange }: {
  label: string; people: any[]; credit?: { name: string; avatarUrl: string }; custom: boolean;
  setCustom: (on: boolean) => void; onChange: (credit: { name: string; avatarUrl?: string }) => void;
}) {
  const name = credit?.name || "";
  return (
    <div>
      <span className={label}>{title}</span>
      <Select
        label={title}
        placeholder="Choose or leave blank"
        value={custom ? "custom" : name}
        onChange={(v) => {
          setCustom(v === "custom");
          if (v === "custom") onChange({ name: "", avatarUrl: "" });
          else onChange({ name: v, avatarUrl: people.find((s) => s.name === v)?.avatarUrl || "" });
        }}
        options={[
          { value: "", label: "Leave blank" },
          ...people.map((s) => ({ value: s.name, label: s.name, image: s.avatarUrl, person: true })),
          { value: "custom", label: "Add freelancer / Custom", action: true },
        ]}
      />
      {custom && (
        <input
          type="text"
          autoFocus={!name}
          aria-label={`${title}, custom`}
          value={name}
          onChange={(e) => onChange({ name: e.target.value })}
          className={`view-in ${field} mt-3`}
          placeholder="Type the name"
        />
      )}
    </div>
  );
}

function PhotoPicker({ media, name, onFile, onRemove }: {
  media?: MediaItem; name: string; onFile: (file?: File) => void; onRemove?: () => void;
}) {
  const [over, setOver] = useState(false);
  const file = media?.file;
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const src = preview || media?.url;

  return (
    <div className="relative">
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); onFile(e.dataTransfer.files?.[0]); }}
        className={`group relative flex cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl text-center transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand/40 ${
          src ? "aspect-video bg-fill" : `min-h-36 border-2 border-dashed px-4 py-6 ${over ? "border-brand bg-brand/10" : "border-fg/20 bg-fill hover:border-fg/40"}`
        }`}
      >
        {src ? (
          <>
            <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute bottom-3 left-3 rounded-full bg-black/70 px-4 py-2 text-sm font-semibold text-white">
              {file ? "Choose a different photo" : "Replace photo"}
            </span>
          </>
        ) : (
          <>
            <ImagePlus aria-hidden="true" className="mb-2 h-7 w-7 text-accent" />
            <span className="text-[15px] font-semibold text-fg">Choose a photo</span>
            <span className="mt-0.5 hidden text-sm text-fg2 sm:block">or drop one here</span>
          </>
        )}
        <input
          type="file"
          accept="image/*"
          aria-label={src ? `Replace ${name}` : `Choose ${name}`}
          onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }}
          className="sr-only"
        />
      </label>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-black/70 text-white transition-colors hover:bg-brand">
          <Trash2 className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
