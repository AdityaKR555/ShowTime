import { CalendarDays, Clock, Globe, Mail, MapPin, Phone, User } from "lucide-react";
import { formatDate, formatTime, getReadableTextColor, isLightColor } from "@/utils/format";
import { getVideoEmbed, loadGoogleFont } from "@/utils/landing";
import { useEffect } from "react";

/*
  Draws the public event page content from an event object.
  It is used by the public page and by the dashboard preview, so both look identical.
  `children` is placed in a side column (the registration panel on the public page).
*/
export default function LandingView({ event, children }) {
  const theme = event.landingPage?.theme || {};
  const primary = theme.primaryColor || "#2F5D4B";
  const background = theme.backgroundColor || "#FFFFFF";
  const fontFamily = theme.fontFamily || "Inter";
  const template = ["modern", "minimal", "bold", "classic"].includes(event.landingPage?.template) ? event.landingPage.template : "modern";
  const minimal = template === "minimal";
  // Light or dark text depending on the organizer's background color.
  const scheme = isLightColor(background) ? "light" : "dark";

  useEffect(() => {
    loadGoogleFont(fontFamily);
    if (template === "classic") loadGoogleFont("Playfair Display");
  }, [fontFamily, template]);

  const sections = [...(event.landingPage?.sections || [])]
    .filter((section) => section.isVisible)
    .sort((a, b) => a.order - b.order);
  // The hero section replaces the default heading when the organizer adds one.
  const hero = sections.find((section) => section.type === "hero");
  const otherSections = sections.filter((section) => section !== hero);

  // Everything inside this wrapper uses the organizer's colors instead of the app theme.
  const style = {
    "--primary": primary,
    "--primary-foreground": getReadableTextColor(primary),
    "--ring": `${primary}88`,
    "--background": background,
    fontFamily: `"${fontFamily}", ui-sans-serif, system-ui, sans-serif`,
    backgroundColor: background,
    backgroundImage: "none",
    color: scheme === "light" ? "#1c1917" : "#f5f5f4",
  };

  return (
    <div className={`${scheme} min-h-full`} style={style}>
      {/* Banner */}
      {event.banner ? (
        <div className={`relative w-full overflow-hidden ${template === "bold" ? "h-60 sm:h-80 lg:h-[26rem]" : "h-52 sm:h-72 lg:h-80"}`}>
          <img src={event.banner} alt="" className="size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          {template === "bold" && <div className="absolute inset-x-0 bottom-0 h-2" style={{ backgroundColor: primary }} />}
        </div>
      ) : (
        <div className={minimal ? "h-1.5" : template === "bold" ? "h-32 sm:h-44" : "h-24 sm:h-32"} style={{ background: `linear-gradient(135deg, ${primary}, ${primary}99)` }} />
      )}

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_380px] lg:gap-12 lg:py-12">
        <div className="min-w-0">
          {/* Heading */}
          <div className="flex items-start gap-4">
            {event.logo && <img src={event.logo} alt="" className="size-14 shrink-0 rounded-xl border object-cover" />}
            <div className="min-w-0">
              <span className="inline-block rounded-full px-3 py-1 text-xs font-semibold" style={{ backgroundColor: `${primary}1f`, color: primary }}>
                {event.category}
              </span>
              <h1
                className={`mt-3 leading-tight ${
                  template === "bold" ? "text-4xl font-extrabold tracking-tight uppercase sm:text-5xl lg:text-6xl" : "text-3xl font-bold sm:text-4xl lg:text-5xl"
                }`}
                style={{ fontFamily: template === "classic" ? '"Playfair Display", Georgia, serif' : "inherit" }}
              >
                {event.name}
              </h1>
              {hero?.title && <p className="mt-3 text-xl font-medium">{hero.title}</p>}
              {hero?.content?.subtitle && <p className="mt-1.5 text-lg opacity-75">{hero.content.subtitle}</p>}
              {hero?.content?.buttonText && (
                <a
                  href="#register"
                  className="mt-5 inline-flex h-11 items-center rounded-xl px-6 text-sm font-semibold"
                  style={{ backgroundColor: primary, color: getReadableTextColor(primary) }}
                >
                  {hero.content.buttonText}
                </a>
              )}
            </div>
          </div>

          {/* Key details */}
          <dl className="mt-8 grid gap-3 sm:grid-cols-2">
            <Detail icon={CalendarDays} label="Date" value={formatDate(event.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} primary={primary} />
            <Detail icon={Clock} label="Time" value={`${formatTime(event.startTime)} - ${formatTime(event.endTime)}`} primary={primary} />
            <Detail
              icon={event.mode === "online" ? Globe : MapPin}
              label={event.mode === "online" ? "Online event" : "Venue"}
              value={event.mode === "online" ? "Link shared after registration" : event.venue}
              primary={primary}
            />
            {event.organizerName && <Detail icon={User} label="Organizer" value={event.organizerName} primary={primary} />}
          </dl>

          {/* Description */}
          <div className="mt-10">
            <SectionTitle template={template} primary={primary}>About this event</SectionTitle>
            <p className="mt-3 leading-relaxed whitespace-pre-line opacity-80">{event.description}</p>
          </div>

          <Media event={event} primary={primary} template={template} />

          {/* Sections added by the organizer */}
          {otherSections.map((section, index) => (
            <Section key={section._id || `${section.type}-${index}`} section={section} event={event} primary={primary} template={template} />
          ))}

          {/* Contact details from the event itself */}
          {(event.contactEmail || event.contactPhone) && !otherSections.some((s) => s.type === "contact") && (
            <div className="mt-10 rounded-2xl border p-5" style={{ borderColor: `${primary}33` }}>
              <h2 className="text-lg font-semibold">Contact the organizer</h2>
              <ContactLines email={event.contactEmail} phone={event.contactPhone} primary={primary} />
            </div>
          )}
        </div>

        {children && <aside id="register" className="scroll-mt-6 lg:sticky lg:top-6 lg:self-start">{children}</aside>}
      </div>
    </div>
  );
}

// Section headings look different in each template.
function SectionTitle({ template, primary, children }) {
  if (template === "bold") {
    return (
      <h2 className="border-l-4 pl-3 text-2xl font-extrabold tracking-tight uppercase" style={{ borderColor: primary }}>
        {children}
      </h2>
    );
  }
  if (template === "classic") {
    return (
      <h2 className="border-b pb-2 text-2xl font-semibold" style={{ fontFamily: '"Playfair Display", Georgia, serif', borderColor: `${primary}44` }}>
        {children}
      </h2>
    );
  }
  return <h2 className="text-xl font-semibold">{children}</h2>;
}

// Gallery images and the promo video (both optional).
function Media({ event, primary, template }) {
  const images = (event.images || []).filter(Boolean);
  const video = getVideoEmbed(event.promoVideo);
  if (!images.length && !video) return null;
  return (
    <div className="mt-10 grid gap-5">
      {video && (
        <div>
          <SectionTitle template={template} primary={primary}>Promo video</SectionTitle>
          {video.kind === "iframe" && (
            <div className="mt-4 aspect-video overflow-hidden rounded-2xl border">
              <iframe src={video.src} title="Promo video" className="size-full" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
            </div>
          )}
          {video.kind === "video" && <video src={video.src} controls preload="metadata" className="mt-4 aspect-video w-full rounded-2xl border bg-black" />}
          {video.kind === "link" && (
            <a href={video.src} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-medium hover:underline" style={{ color: primary }}>
              Watch the promo video
            </a>
          )}
        </div>
      )}
      {images.length > 0 && (
        <div>
          <SectionTitle template={template} primary={primary}>Gallery</SectionTitle>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="gallery">
            {images.map((url, index) => (
              <li key={`${url}-${index}`} className={`overflow-hidden rounded-xl border ${index === 0 && images.length > 2 ? "col-span-2 row-span-2" : ""}`}>
                <img src={url} alt={`${event.name} photo ${index + 1}`} loading="lazy" className="aspect-[4/3] size-full object-cover" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Detail({ icon: Icon, label, value, primary }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border p-3.5" style={{ borderColor: `${primary}26` }}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `${primary}1f`, color: primary }}>
        <Icon className="size-[18px]" />
      </span>
      <div className="min-w-0">
        <dt className="text-xs font-medium opacity-60">{label}</dt>
        <dd className="text-sm font-semibold break-words">{value}</dd>
      </div>
    </div>
  );
}

function ContactLines({ email, phone, primary }) {
  return (
    <div className="mt-3 grid gap-2 text-sm">
      {email && (
        <a href={`mailto:${email}`} className="inline-flex items-center gap-2 hover:underline" style={{ color: primary }}>
          <Mail className="size-4" /> {email}
        </a>
      )}
      {phone && (
        <a href={`tel:${phone}`} className="inline-flex items-center gap-2 hover:underline" style={{ color: primary }}>
          <Phone className="size-4" /> {phone}
        </a>
      )}
    </div>
  );
}

function Section({ section, event, primary, template }) {
  const content = section.content || {};
  const items = Array.isArray(content.items) ? content.items : [];
  const title = section.title ? <SectionTitle template={template} primary={primary}>{section.title}</SectionTitle> : null;
  const border = { borderColor: `${primary}26` };

  switch (section.type) {
    case "about":
      return (
        <div className="mt-10">
          {title}
          <p className="mt-3 leading-relaxed whitespace-pre-line opacity-80">{content.description}</p>
        </div>
      );

    case "highlights":
      if (!items.length) return null;
      return (
        <div className="mt-10">
          {title}
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {items.map((item, index) => (
              <li key={index} className="rounded-xl border p-4" style={border}>
                <p className="font-semibold">{item.title}</p>
                {item.description && <p className="mt-1 text-sm opacity-70">{item.description}</p>}
              </li>
            ))}
          </ul>
        </div>
      );

    case "schedule":
      if (!items.length) return null;
      return (
        <div className="mt-10">
          {title}
          <ol className="mt-4 grid gap-0 border-l-2" style={{ borderColor: `${primary}44` }}>
            {items.map((item, index) => (
              <li key={index} className="relative pb-5 pl-5 last:pb-0">
                <span className="absolute top-1.5 -left-[7px] size-3 rounded-full" style={{ backgroundColor: primary }} />
                <p className="text-xs font-semibold" style={{ color: primary }}>{item.time}</p>
                <p className="font-semibold">{item.title}</p>
                {item.description && <p className="text-sm opacity-70">{item.description}</p>}
              </li>
            ))}
          </ol>
        </div>
      );

    case "speakers":
      if (!items.length) return null;
      return (
        <div className="mt-10">
          {title}
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {items.map((item, index) => (
              <li key={index} className="flex items-center gap-3 rounded-xl border p-3.5" style={border}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold" style={{ backgroundColor: `${primary}1f`, color: primary }}>
                  {(item.name || "?").slice(0, 1).toUpperCase()}
                </span>
                <div>
                  <p className="font-semibold">{item.name}</p>
                  {item.role && <p className="text-sm opacity-70">{item.role}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      );

    case "sponsors":
      if (!items.length) return null;
      return (
        <div className="mt-10">
          {title}
          <ul className="mt-4 flex flex-wrap gap-2">
            {items.map((item, index) => (
              <li key={index} className="rounded-full border px-4 py-1.5 text-sm font-medium" style={border}>
                {item.name}
              </li>
            ))}
          </ul>
        </div>
      );

    case "venue":
      return (
        <div className="mt-10">
          {title}
          <div className="mt-3 rounded-xl border p-4" style={border}>
            <p className="font-semibold">{content.address || (event.mode === "online" ? "Online event" : event.venue)}</p>
            {content.notes && <p className="mt-1 text-sm whitespace-pre-line opacity-70">{content.notes}</p>}
          </div>
        </div>
      );

    case "faq":
      if (!items.length) return null;
      return (
        <div className="mt-10">
          {title}
          <div className="mt-4 grid gap-3">
            {items.map((item, index) => (
              <div key={index} className="rounded-xl border p-4" style={border}>
                <p className="font-semibold">{item.question}</p>
                <p className="mt-1 text-sm whitespace-pre-line opacity-70">{item.answer}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case "contact": {
      const email = content.email || event.contactEmail;
      const phone = content.phone || event.contactPhone;
      return (
        <div className="mt-10 rounded-2xl border p-5" style={border}>
          {title}
          {content.message && <p className="mt-2 text-sm opacity-75">{content.message}</p>}
          <ContactLines email={email} phone={phone} primary={primary} />
        </div>
      );
    }

    default:
      return null;
  }
}
