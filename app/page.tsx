import Link from "next/link";
import CursorGlow from "./CursorGlow";
import Disclosure from "./Disclosure";
import { FractalTerminalButton } from "./fractal/FractalTerminal";
import ScrollForward from "./ScrollForward";
import Term from "./Term";
import TechIcons from "./TechIcons";
import TypedIntro from "./TypedIntro";

const t1dExplainer = (
  <>
    <p>type&nbsp;1 diabetes is an autoimmune condition. the immune system destroys the cells in the pancreas that make insulin, the hormone that lets the body use the sugar in its blood. without insulin the body can&apos;t run, so from diagnosis on, every dose has to come from outside, every day, for life. there is no cure.</p>
    <p>it is not caused by eating too much sugar, by weight, or by anything a person did. the predisposition is genetic, and what actually triggers it is still not fully understood. it often shows up in childhood but can start at any age.</p>
    <p>type&nbsp;2 is a different disease. the body still makes insulin but stops responding to it well. it&apos;s far more common, around nine in ten cases, and it&apos;s what most people picture when they hear &ldquo;diabetes.&rdquo; genetics and age matter there too; it is not simply a lifestyle verdict, and it isn&apos;t what my mom has.</p>
    <p>managing type&nbsp;1 means dosing insulin for every meal, watching glucose around the clock, and correcting in both directions, with no days off. too little insulin is dangerous over months; too much is dangerous within the hour.</p>
    <p>i care about the technology that carries that load, and i also try to correct the story people tell about diabetes whenever i get the chance. most of what i&apos;ve heard about it over the years was wrong, and the assumptions land on real people.</p>
  </>
);

const heroDescriptors = [
  "engineer",
  "synesthete",
  "socialized medicine admirer",
  "Apple Shortcuts enthusiast",
  "detail-oriented developer",
  "open-source contributor",
  "imposter syndrome's worst nightmare",
  "sudoku addict",
  "St. Louisan",
  "Duolingo chess student",
  "life-long learner",
  "pharmacy benefit manager hater",
  "BMad Method fan",
  "Dracula theme user",
];

// These already read as a complete predicate on their own — no "a"/"an" gets typed before them.
const heroNoArticleDescriptors = ["imposter syndrome's worst nightmare"];

export default function Home() {
  return (
    <>
      <CursorGlow />
      <ScrollForward />

      <div className="shell">
        <aside className="rail">
          <div className="rail-top">
            <TypedIntro
              className="hero-intro"
              descriptors={heroDescriptors}
              noArticleDescriptors={heroNoArticleDescriptors}
            />
            <nav>
              <ul className="nav-list">
                <li><a href="#about">about</a></li>
                <li><a href="#experience">experience</a></li>
                <li><a href="#projects">projects</a></li>
                <li><a href="#contact">contact</a></li>
                <li><Link href="/garden">garden</Link></li>
              </ul>
            </nav>
          </div>
          <div className="rail-bottom">
            <div className="socials">
              <a href="mailto:contact@abbyressner.com" aria-label="email">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 6h18v12H3z"/><path d="m3 7 9 6 9-6"/></svg>
              </a>
              <a href="https://linkedin.com/in/abby-ressner" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 11v5M8 8v.01M12 16v-3.5a1.5 1.5 0 0 1 3 0V16M12 11.5V16"/></svg>
              </a>
              <a href="https://github.com/abbyressner" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2-.2 4.5-1 4.5-4.5a3.5 3.5 0 0 0-1-2.5c.1-.2.4-1.2-.1-2.5 0 0-.8-.3-2.8 1a9.6 9.6 0 0 0-5 0C7.8 5.7 7 6 7 6c-.5 1.3-.2 2.3-.1 2.5A3.5 3.5 0 0 0 6 11c0 3.4 2.5 4.3 4.5 4.5-.3.3-.5.8-.5 1.5V21"/></svg>
              </a>
            </div>
          </div>
        </aside>

        <main className="content">
          <section id="about" className="about">
            <h2 className="label">about</h2>
            <p>i&apos;m a senior at <strong>Grinnell College</strong> studying computer science with a concentration in statistics (graduating May&nbsp;2027), and i&apos;m looking for a new-grad software or data engineering role in health tech, medical devices, or healthcare more broadly.</p>
            <Disclosure label="why healthcare?">
              <p>my mom has lived with <Term
                def="an autoimmune condition where the body stops making insulin entirely. not caused by diet or lifestyle, and not the same disease as type 2."
                modal={{ title: "type 1 diabetes, briefly", content: t1dExplainer }}
              >type&nbsp;1 diabetes</Term> for most of her life, and growing up i watched how directly her health depended on a stack of devices actually working. the insulin pump, whose algorithm re-evaluates every five minutes and adjusts her basal rate and delivers correction boluses to hold a target glucose, and which, depending on the generation of the system, either kept her steady over the long term or didn&apos;t. the continuous glucose monitor, whose accuracy still varies meaningfully between brands, and within a single sensor between its first day and its last. the new infusion set every few days, the new sensor about every week, and the two-hour warm-up before a fresh one will report anything. the pairing between devices that may or may not work out of the box. even ordering supplies, through a website that adds friction to something she has no choice but to do.</p>
              <p>seeing all of that up close, and watching which parts improved over the years and which stagnated, gave me a close-up view of what still needs to be built in healthcare technology. it&apos;s the reason i built <a href="#projects">refillr</a>, an iOS app for tracking and refilling medications, and the reason i want to keep working on this: better interfaces, better data infrastructure, tools that ease the burden of managing a chronic condition around the clock.</p>
            </Disclosure>
            <p>this past summer i was a data engineering intern at <strong>Eli Lilly and Company</strong>, on the Consumer Data Engineering team within Business Insights &amp; Analytics, working on how a global team builds <Term def="A dataset built and maintained like a software product: owned, documented, versioned, and reliable enough for other teams to build on.">data products</Term> with <Term def="AI systems that plan and carry out multi-step tasks on their own, calling tools and making decisions along the way, rather than answering a single prompt.">AI agents</Term> in a regulated environment.</p>
            <p>outside of classes, i&apos;m on the leadership team of <strong>Girls Who Code</strong> at Grinnell; we run a weekly after-school club at the local middle school covering programming fundamentals and robotics, and mostly getting girls excited about computer science.</p>
            <p>i&apos;m available starting June&nbsp;2027.</p>
          </section>

          <section id="experience">
            <h2 className="label">experience</h2>
            <article className="role">
              <div className="role-top">
                <h3>Eli Lilly and Company</h3>
                <span className="meta">summer 2026</span>
              </div>
              <p className="role-title">Data Engineering Intern · Consumer Data Engineering, Business Insights &amp; Analytics</p>
              <ul className="role-points">
                <li><b>defined AI-assisted development standards</b> for BI&amp;A&apos;s agentic data product initiative: standards that hold up in a regulated, <Term def="Protected Health Information: any health data that can be tied to a person. regulated under HIPAA in the US, so systems that touch it have strict rules about access, handling, and audit.">PHI</Term>-sensitive environment, with <Term def="writing a precise, reviewable specification of what a system should do before any code is written, then building (and having AI build) against that spec rather than against a conversation.">spec-driven development</Term> at the core.</li>
                <li>evaluated spec-driven development frameworks (Superpowers, GitHub Spec Kit, and the <Term def="an open-source framework for AI-assisted software development. it gives AI agents defined roles (analyst, architect, developer, and so on) and structured workflows so they build from specs and stories rather than free-form prompts." link={{ href: "https://docs.bmad-method.org", label: "docs" }}>BMad Method</Term>) for enterprise fit and for fit with the team&apos;s existing day-to-day workflows, and <b>made the recommendation the team adopted</b>.</li>
                <li><b>architected and built a BMad module</b> for the team&apos;s <Term def="a cloud platform for storing and processing large datasets, built around Apache Spark. widely used for enterprise data engineering.">Databricks</Term> data product pipeline, covering the full cycle: vendor intake, <Term def="comparing a new data source against the existing table structure to see what fits as-is and what needs a new column or table.">schema fit/gap</Term>, spec generation, story creation, review, and <Term def="User Acceptance Testing: the final check where the people who requested the work confirm it does what they asked, before it goes to production.">UAT</Term> sign-off. it replaced a manually maintained, non-version-controlled Excel source-to-target mapping with <b>a human- and machine-readable spec that lives in Git</b>, can be updated by AI, and holds transformation logic out by design, so the spec stays a stable interface between requirements and the downstream <Term def="Extract, Transform, Load: the code that pulls data from a source, reshapes it, and writes it into the destination tables.">ETL</Term> implementation.</li>
                <li>estimated by the team&apos;s leads to <b>cut data product delivery time by two to four weeks</b>, by catching mapping discrepancies at spec review rather than at UAT, where a catch sends the modeling team back through a full rework cycle.</li>
                <li>built with BMad&apos;s own module-builder tooling; packaged, validated, and wrote cross-platform install scripts for macOS, Linux, and Windows. delivered on a review branch as a <b>working <Term def="Minimum Viable Product: a first working version with the core functionality in place, built to be tested and extended rather than to be final.">MVP</Term></b> for the team to carry forward.</li>
                <li>wrote and produced a narrated explainer for the module with <b>Remotion and ElevenLabs</b>, storyboarded across nine scenes with an automated layout audit so the design reference couldn&apos;t drift from the video.</li>
                <li>worked on a <b>globally distributed agile team of 20+ engineers</b>, tracked in Jira, across roughly 11 vendor sources covering prescription claims, call records, and medication dispense history. day-to-day in <b>GitHub and Claude Code</b>, with conventional commits and PR review throughout.</li>
              </ul>
            </article>
          </section>

          <section id="projects">
            <h2 className="label">projects</h2>
            <div className="cards">
              <article className="card" tabIndex={0}>
                <div className="card-top">
                  <h3>refillr</h3>
                  <TechIcons techs={["Swift", "iOS"]} />
                </div>
                <p>an iOS app for tracking, managing, and refilling medications and supplements, with a customizable interface backed by the NIH&apos;s dietary supplement label and prescription drug databases.</p>
                <a className="card-link" href="https://github.com/abbyressner/refillr" target="_blank" rel="noopener noreferrer">view on GitHub →</a>
              </article>
              <article className="card" tabIndex={0}>
                <div className="card-top">
                  <h3>fractal-stack</h3>
                  <TechIcons techs={["C", "CUDA"]} />
                </div>
                <p>a GPU-accelerated fractal flame generator in C and CUDA. each layer is a chaos-game orbit of weighted affine transforms (linear, sinusoidal, spherical, swirl), traced on the GPU into hit-count histograms, then log-density colorized and stacked into one image. comes with a terminal UI for building configs.</p>
                <FractalTerminalButton />
                <a className="card-link" href="https://github.com/zbschwab/fractal-stack" target="_blank" rel="noopener noreferrer">view on GitHub →</a>
              </article>
              <article className="card" tabIndex={0}>
                <div className="card-top">
                  <h3>Non-Human Vision</h3>
                  <TechIcons techs={["Unity", "Meta Quest"]} />
                </div>
                <p>a VR experience for Meta Quest&nbsp;3 that simulates how animals and insects perceive their surroundings, inspired by the toBeeView research project and built by a five-person agile team in Software Design &amp; Development.</p>
                <a className="card-link" href="https://github.com/abbyressner/csc324-group-project" target="_blank" rel="noopener noreferrer">view on GitHub →</a>
              </article>
            </div>
          </section>

          <footer id="contact">
            <p>say hello at <a href="mailto:contact@abbyressner.com" aria-label="email contact at abbyressner dot com">contact [at] abbyressner [dot] com</a></p>
            <p>© 2026 abigail ressner</p>
          </footer>
        </main>
      </div>
    </>
  );
}
