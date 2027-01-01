import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, LayoutGrid, Menu, Play, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CONTACT_EMAIL, GITHUB_URL, LINKEDIN_PROFILE_URL, RESUME_URL, SCHEDULE_URL } from "../src/contact-links";
import { SITE_MODE_HREFS } from "../src/site-mode";
import { featured, jobs, moreWork, type Project } from "./work";
import { ProjectViewer } from "./ProjectViewer";
import { Postcard } from "./Postcard";
import goose from "./art/goose.svg";
import letter from "./art/letter.svg";
import plane from "./art/flight.svg";
import { prepareArtwork, Waterloo } from "./scene/Waterloo";
import "../src/site-theme.css";
import "./preview.css";

const name = { given: "Ray", surname: "Xu" };
const sections = ["Projects", "Experience", "About", "Contact"];
const socials = [{ name: "GitHub", url: GITHUB_URL }, { name: "LinkedIn", url: LINKEDIN_PROFILE_URL }];

function Header({ night, toggle, onWrite }: { night: boolean; toggle: () => void; onWrite: () => void }) {
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  const [raised, setRaised] = useState(false);
  const [submerged, setSubmerged] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open) header.current?.querySelector<HTMLAnchorElement>("nav a")?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const anchors = sections.map(label => document.getElementById(label.toLowerCase())).filter(el => el !== null);
    const about = document.getElementById("about");
    const water = document.getElementById("experience")!;
    const update = () => {
      setRaised(scrollY > 28);
      setSubmerged(water.getBoundingClientRect().top <= (header.current?.offsetHeight ?? 0) + 12);
      const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      const current = anchors.filter(el => el.getBoundingClientRect().top <= innerHeight * 0.35);
      const viewingAbout = location.hash === "#about" && about && about.getBoundingClientRect().top >= (header.current?.offsetHeight ?? 0) - 2;
      setActive(atEnd ? (viewingAbout ? "about" : "contact") : current.at(-1)?.id ?? "");
    };
    const closeOutside = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setOpen(false);
    };
    update();
    const dimensions = new ResizeObserver(update);
    anchors.forEach(anchor => dimensions.observe(anchor));
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("hashchange", update);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      dimensions.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("hashchange", update);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, []);

  return (
    <header ref={header} className="page-header" data-raised={raised || open} data-open={open} data-submerged={submerged}
      onKeyDown={e => {
        if (e.key === "Escape" && open) {
          setOpen(false);
          menu.current?.focus();
        }
      }}>
      <div className="wrap nav-content">
        <a className="wordmark" href="#home" aria-label="Ray Xu home" onClick={() => setOpen(false)}>
          <img alt="" src={goose} /> Ray Xu
        </a>
        <nav aria-label="Main navigation" id="navigation">
          {sections.map(label => (
            <a key={label} href={"#" + label.toLowerCase()} onClick={() => setOpen(false)}
              aria-current={active === label.toLowerCase() ? "location" : undefined}>
              {label}
            </a>
          ))}
        </nav>
        <div className="nav-end">
          <div className="socials">
            <button type="button" aria-label="Send a message to Ray" title="Send a message" aria-haspopup="dialog" onClick={onWrite}>
              <img alt="" src={letter} width="24" height="18" />
            </button>
            {socials.map(({ name, url }) => (
              <a key={name} href={url} target="_blank" rel="noreferrer" aria-label={name}>
                <span className={name.toLowerCase()} />
              </a>
            ))}
          </div>
          <button className="theme" type="button" role="switch" aria-label="Night mode" aria-checked={night}
            title={night ? "Switch to day" : "Switch to night"} onClick={toggle}>
            <span className="sky-switch" aria-hidden="true">
              <span className="clouds" /><span className="switch-stars" /><span className="sun-moon" />
            </span>
          </button>
          <button className="nav-toggle" type="button" ref={menu} aria-expanded={open} aria-controls="navigation"
            aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Flight() {
  const [looping, setLooping] = useState(false);
  return (
    <div className="flight">
      <svg viewBox="0 0 265 104" fill="none" aria-hidden="true">
        <path d="M3 84C49 96 108 76 119 47C134 7 64 10 79 47C98 89 172 57 222 19"
          stroke="currentColor" strokeWidth="1.6" strokeDasharray="5 7" strokeLinecap="round" />
      </svg>
      <button type="button" aria-label="Make the plane do a loop" onClick={() => setLooping(true)}>
        <img alt="" src={plane} className={looping ? "looping" : ""} onAnimationEnd={() => setLooping(false)} />
      </button>
    </div>
  );
}

function HeroTitleWeight() {
  return <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
    <defs>
      <filter id="hero-title-weight" x="-20%" y="-30%" width="140%" height="160%"
        primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
        {/* Trim the fill itself. Don’t blend back the larger silhouette, which leaves a halo. */}
        <feMorphology in="SourceGraphic" operator="erode" radius=".0014 .00378" />
        <feOffset dx="-.00085" dy=".0028" />
      </filter>
    </defs>
  </svg>;
}

function Hero({ tour }: { tour: () => void }) {
  return (
    <section className="hero" id="home" aria-labelledby="intro">
      <div className="wrap hero-wrap">
        <div className="intro">
          <h1 id="intro"><span className="hero-title-run">{name.given} <span className="title-depth-source">{name.surname}</span></span></h1>
          <p className="hero-credentials">
            <span>CS @ <a href="https://uwaterloo.ca/" target="_blank" rel="noreferrer">
              <img className="waterloo-credential-logo" src="/uwaterloo-shield.png" alt="" />Waterloo</a></span>
            <span>SWE @ <a href="#experience"><img src="/tirivelo-mark.png" alt="" />TiriVelo</a></span>
            <span>Prev. @ <a href="#experience"><img src="/nokia-mark.png" alt="" />Nokia</a></span>
          </p>
          <div className="hero-actions">
            <a className="action" href="#projects">View projects <ArrowDown /></a>
            <button className="play-tour" type="button" onClick={tour}>
              <span><Play size={13} fill="currentColor" strokeWidth={1.5} /></span> Quick tour
            </button>
          </div>
        </div>
        <Flight />
      </div>
    </section>
  );
}

function Projects({ show }: { show: (project: Project) => void }) {
  const [all, setAll] = useState(false);
  return (
    <section id="projects" className="wrap projects" aria-labelledby="projects-title">
      <div className="section-top">
        <h2 id="projects-title">{all ? "All projects" : "Selected work"}</h2>
        <button className="section-link" type="button" aria-expanded={all} aria-controls="project-index"
          onClick={event => {
            setAll(!all);
            event.currentTarget.closest("section")?.scrollIntoView({ block: "start" });
          }}>
          {all ? <>Featured <LayoutGrid /></> : <>All projects <ArrowRight /></>}
        </button>
      </div>
      <div id="project-index" className={all ? "work-list" : "work-grid"}>
        {featured.map(project => (
          <button type="button" className="project" key={project.id} onClick={() => show(project)}
            aria-label={"Explore " + project.title} aria-describedby={project.id + "-summary"} aria-haspopup="dialog">
            <span className="cover" data-demo-origin={project.id === "invisiboard" ? "keyboard" : project.id} aria-hidden="true"><span className={project.id} /></span>
            <span className="work-title">{project.title}</span>
            <span className="summary" id={project.id + "-summary"}>{project.summary}</span>
            {!all && <span className="highlight"><project.icon aria-hidden="true" />{project.highlight}</span>}
            <ArrowUpRight className="open-arrow" aria-hidden="true" />
          </button>
        ))}
        {all && moreWork.map(item => (
          <a key={item.title} className="project" href={GITHUB_URL + item.repo} target="_blank" rel="noreferrer">
            <span className="work-title">{item.title}</span>
            <span className="summary">{item.summary}</span>
            <span className="source">GitHub <ArrowUpRight /></span>
          </a>
        ))}
      </div>
    </section>
  );
}

function Experience() {
  return (
    <section className="wrap split" id="experience" aria-labelledby="experience-title">
      <h2 id="experience-title">Experience</h2>
      <div className="jobs">
        {jobs.map(job => (
          <article key={job.name}>
            <div className="company"><img src={job.logo} alt="" /></div>
            <div>
              <div className="job-header">
                <h3><a href={job.url} target="_blank" rel="noreferrer">{job.name} <ArrowUpRight /></a></h3>
                <span>{job.dates}</span>
              </div>
              <strong>Software Engineering Intern</strong>
              <p>{job.description}</p>
              <p className="stack">{job.stack}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="wrap split" id="about" aria-labelledby="about-title">
      <h2 id="about-title">About me</h2>
      <div className="bio">
        <p>I’m Ray Xu, a computer science student from Ottawa. I build backends and use machine learning to teach computers to recognize movements as small as a tap on a desk.</p>
        <p>I’m in the top 1% on Monkeytype. Away from the keyboard, I’m usually playing soccer or pickleball, at the gym, or baking.</p>
        <a className="section-link" href={SITE_MODE_HREFS.minimal}>What I’m up to now <ArrowUpRight /></a>
      </div>
    </section>
  );
}

function Contact({ onWrite }: { onWrite: () => void }) {
  // On a direct visit the browser can look for #contact before React mounts the footer.
  useLayoutEffect(() => {
    if (location.hash === "#contact") document.getElementById("contact")?.scrollIntoView({ behavior: "instant" });
  }, []);

  return (
    <footer id="contact">
      <div className="wrap">
        <div className="outro">
          <div>
            <h2>Let’s talk.</h2>
            <p>I’m looking for a software engineering internship for summer 2027.</p>
          </div>
          <div className="contact-actions">
            <button type="button" className="action" aria-haspopup="dialog" onClick={onWrite}>
              Send a message <img alt="" src={letter} width="24" height="18" />
            </button>
            <a className="section-link" href={SCHEDULE_URL} target="_blank" rel="noreferrer">Book a call <ArrowUpRight /></a>
          </div>
        </div>
        <div className="footer-links">
          <a href="#home" className="back"><img src={goose} alt="" />Back to top <ArrowUp /></a>
          <div>
            {CONTACT_EMAIL && <a href={"mailto:" + CONTACT_EMAIL}>Email</a>}
            {RESUME_URL && <a href={RESUME_URL}>Résumé</a>}
            {socials.map(s => <a key={s.url} href={s.url} target="_blank" rel="noreferrer">{s.name}</a>)}
            <a href={SITE_MODE_HREFS.minimal}>Minimal</a>
            <a href="/original/">Original site</a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function Portfolio({ initialProject, introPlaying }: { initialProject?: Project; introPlaying: boolean }) {
  const [viewer, setViewer] = useState<Project | "tour" | "postcard" | null>(initialProject ?? null);
  const openPostcard = () => setViewer("postcard");
  const [night, setNight] = useState(() => document.documentElement.dataset.theme === "dark");
  const scene = useRef<HTMLDivElement>(null);
  const requestedNight = useRef(night);

  async function toggle() {
    const next = !requestedNight.current;
    requestedNight.current = next;
    if (scene.current) await prepareArtwork(scene.current, next);
    if (requestedNight.current === next) setNight(next);
  }

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = night ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", night ? "#0d1c43" : "#a7daff");
    try { localStorage.setItem("ray-design-preview", night ? "night" : "day"); }
    catch { /* The switch still works for this visit. */ }
  }, [night]);

  return (
    <>
      <Waterloo ref={scene} name={name} night={night} suspended={viewer !== null} />
      <a className="skip" href="#projects">Skip to projects</a>
      <Header night={night} toggle={toggle} onWrite={openPostcard} />
      <main>
        <HeroTitleWeight />
        <Hero tour={() => setViewer("tour")} />
        <Projects show={setViewer} />
        <Experience />
        <About />
      </main>
      <Contact onWrite={openPostcard} />
      <Postcard open={viewer === "postcard"} onDismiss={() => setViewer(null)} />
      {viewer && viewer !== "postcard" && <ProjectViewer project={viewer} introPlaying={introPlaying} onDismiss={() => setViewer(null)} />}
    </>
  );
}
