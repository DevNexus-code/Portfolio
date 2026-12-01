(function () {
  "use strict";

  const data = window.NEXUS_DATA;
  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 1. Mobile Profile Photo Navigation Drawer
  const menuToggle = document.getElementById("mobile-menu-toggle");
  const menuCloseBtn = document.getElementById("mobile-menu-close");
  const mobileDrawer = document.getElementById("mobile-navigation-drawer");

  function setDrawerOpen(open) {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute(
      "aria-label",
      open ? "Close navigation menu" : "Open navigation menu"
    );
    mobileDrawer.hidden = !open;
    if (menuCloseBtn) menuCloseBtn.hidden = !open;
  }

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", function () {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      setDrawerOpen(!isExpanded);
    });

    if (menuCloseBtn) {
      menuCloseBtn.addEventListener("click", function () {
        setDrawerOpen(false);
      });
    }

    mobileDrawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        setDrawerOpen(false);
      });
    });
  }

  // 2. Resume View / Download Modal Dialog (MEGA Cloud Server Proxy if configured)
  const libDialog = document.getElementById("library-preview-dialog");
  const libDialogClose = document.getElementById("close-library-preview");
  const libDialogTitle = document.getElementById("library-preview-title");
  const libDialogMeta = document.getElementById("library-preview-meta");
  const libDialogDownload = document.getElementById("library-preview-download");
  const libDialogMega = document.getElementById("library-preview-mega");
  const libDialogStage = document.getElementById("library-preview-stage");

  const resumeDialog = document.getElementById("resume-dialog");
  const closeResumeBtn = document.getElementById("close-resume-dialog");
  const resumeContactLink = document.getElementById("resume-contact-link");

  function renderHtml5ResumeDocxBlocks(stageEl, blocks) {
    stageEl.innerHTML = "";
    const sheet = document.createElement("article");
    sheet.style.cssText =
      "max-width:46rem;margin-inline:auto;padding:1.5rem;border-radius:0.75rem;border:1px solid var(--border-subtle);background:#0E1420;color:#D8E1ED;font-size:0.85rem;line-height:1.6;";
    blocks.forEach(function (block) {
      if (block.kind === "name") {
        const h = document.createElement("h4");
        h.style.cssText = "font-size:1.35rem;font-weight:700;color:#F4F7FB;";
        h.textContent = block.text;
        sheet.appendChild(h);
      } else if (block.kind === "subtitle") {
        const p = document.createElement("p");
        p.style.cssText = "font-weight:600;color:var(--accent-cyan);margin-bottom:0.25rem;";
        p.textContent = block.text;
        sheet.appendChild(p);
      } else if (block.kind === "contact") {
        const p = document.createElement("p");
        p.className = "mono-tech";
        p.style.cssText = "font-size:0.74rem;color:var(--text-muted);margin-bottom:0.5rem;";
        p.textContent = block.text;
        sheet.appendChild(p);
      } else if (block.kind === "section") {
        const h = document.createElement("h5");
        h.className = "mono-tech";
        h.style.cssText =
          "margin-top:1rem;margin-bottom:0.4rem;padding-bottom:0.25rem;border-bottom:1px solid rgba(57,221,245,0.25);font-size:0.72rem;letter-spacing:0.15em;text-transform:uppercase;color:var(--accent-cyan);";
        h.textContent = block.text;
        sheet.appendChild(h);
      } else if (block.kind === "entry") {
        const row = document.createElement("div");
        row.style.cssText =
          "display:flex;flex-wrap:wrap;justify-content:space-between;gap:0.35rem 1rem;margin-top:0.5rem;";
        const left = document.createElement("strong");
        left.style.color = "#F4F7FB";
        left.textContent = block.left;
        row.appendChild(left);
        if (block.right) {
          const right = document.createElement("span");
          right.className = "mono-tech";
          right.style.cssText = "font-size:0.75rem;color:var(--accent-cyan);";
          right.textContent = block.right;
          row.appendChild(right);
        }
        sheet.appendChild(row);
      } else if (block.kind === "bullet") {
        const row = document.createElement("p");
        row.style.cssText = "margin:0.2rem 0 0 0.75rem;font-size:0.8rem;color:#C7D3E3;";
        row.textContent = "• " + (block.label ? block.label + ": " : "") + block.text;
        sheet.appendChild(row);
      } else {
        const p = document.createElement("p");
        p.style.cssText = "margin-top:0.25rem;font-size:0.8rem;color:#C7D3E3;";
        p.textContent = block.text;
        sheet.appendChild(p);
      }
    });
    stageEl.appendChild(sheet);
  }

  document.querySelectorAll("[data-open-resume]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setDrawerOpen(false);
      const apiBase = ((data && data.libraryApiBase) || "").replace(/\/+$/, "");
      if (apiBase && libDialog && libDialogStage) {
        const resumeName =
          (data.profile && data.profile.resumeFilename) ||
          "GOKUL_PRASANTH_S_Resume.docx";
        if (libDialogTitle) libDialogTitle.textContent = "GOKULPRASANTH S — Resume";
        if (libDialogMeta) libDialogMeta.textContent = "Verified Resume · " + resumeName;
        if (libDialogMega) libDialogMega.hidden = true;
        if (libDialogDownload) {
          libDialogDownload.hidden = false;
          libDialogDownload.href = apiBase + "/api/resume";
          libDialogDownload.setAttribute("download", resumeName);
        }
        libDialogStage.innerHTML = "";
        const loadingMsg = document.createElement("p");
        loadingMsg.style.cssText =
          "padding:2rem;text-align:center;font-size:0.85rem;color:var(--text-muted);";
        loadingMsg.textContent = "Loading resume preview...";
        libDialogStage.appendChild(loadingMsg);
        if (typeof libDialog.showModal === "function") libDialog.showModal();
        fetch(apiBase + "/api/resume?mode=preview")
          .then(function (res) {
            if (!res.ok) throw new Error("Failed");
            return res.json();
          })
          .then(function (json) {
            if (json && json.kind === "docx" && Array.isArray(json.blocks)) {
              renderHtml5ResumeDocxBlocks(libDialogStage, json.blocks);
            }
          })
          .catch(function () {
            libDialogStage.innerHTML = "";
            const errMsg = document.createElement("p");
            errMsg.style.cssText =
              "padding:2rem;text-align:center;font-size:0.85rem;color:var(--text-muted);";
            errMsg.textContent =
              "Preview unavailable right now. Use Download above to get " + resumeName + ".";
            libDialogStage.appendChild(errMsg);
          });
        return;
      }
      if (resumeDialog && typeof resumeDialog.showModal === "function") {
        resumeDialog.showModal();
      } else {
        window.location.hash = "#contact";
      }
    });
  });

  if (closeResumeBtn && resumeDialog) {
    closeResumeBtn.addEventListener("click", function () {
      resumeDialog.close();
    });
  }

  if (resumeContactLink && resumeDialog) {
    resumeContactLink.addEventListener("click", function () {
      resumeDialog.close();
    });
  }

  // 3. Render Skills Categories
  const skillsGrid = document.getElementById("skills-grid");
  if (skillsGrid && data && Array.isArray(data.skills)) {
    skillsGrid.innerHTML = "";
    data.skills.forEach(function (group) {
      const card = document.createElement("article");
      card.className = "nexus-card nexus-card-interactive card-pad";

      const header = document.createElement("div");
      header.style.cssText =
        "display:flex;justify-content:space-between;align-items:center;padding-bottom:0.75rem;border-bottom:1px solid var(--border-subtle);";

      const title = document.createElement("h3");
      title.style.cssText = "font-size:1rem;font-weight:600;";
      title.textContent = group.category;

      const count = document.createElement("span");
      count.className = "mono-tech";
      count.style.cssText = "font-size:0.72rem;color:var(--text-muted);";
      count.textContent = String(group.items.length);

      header.appendChild(title);
      header.appendChild(count);

      const ul = document.createElement("ul");
      ul.className = "tech-pill-list";
      ul.style.marginTop = "1rem";
      group.items.forEach(function (item) {
        const li = document.createElement("li");
        li.className = "tech-pill";
        li.textContent = item;
        ul.appendChild(li);
      });

      card.appendChild(header);
      card.appendChild(ul);
      skillsGrid.appendChild(card);
    });
  }

  // 4. Projects Rendering & Filter Tabs
  const projectFiltersEl = document.getElementById("project-filters");
  const projectsGridEl = document.getElementById("projects-grid");
  const projectsEmptyEl = document.getElementById("projects-empty");
  const resetProjectBtn = document.getElementById("reset-project-filter");

  if (projectFiltersEl && projectsGridEl && data) {
    const categories = [
      "All",
      "Full Stack",
      "Python",
      "MERN",
      "AI / Data",
      "E-Commerce",
    ];
    let activeProjectFilter = "All";

    function renderProjectFilters() {
      projectFiltersEl.innerHTML = "";
      categories.forEach(function (cat) {
        const count =
          cat === "All"
            ? data.projects.length
            : data.projects.filter(function (p) {
                return p.category === cat || p.categories.includes(cat);
              }).length;

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "filter-btn";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(activeProjectFilter === cat));
        btn.textContent = cat + " (" + count + ")";
        btn.addEventListener("click", function () {
          activeProjectFilter = cat;
          renderProjectFilters();
          renderProjects();
        });
        projectFiltersEl.appendChild(btn);
      });
    }

    function renderProjects() {
      const list =
        activeProjectFilter === "All"
          ? data.projects
          : data.projects.filter(function (p) {
              return (
                p.category === activeProjectFilter ||
                p.categories.includes(activeProjectFilter)
              );
            });

      projectsGridEl.innerHTML = "";
      if (projectsEmptyEl) {
        projectsEmptyEl.hidden = list.length > 0;
      }

      list.forEach(function (proj) {
        const article = document.createElement("article");
        article.className = "nexus-card nexus-card-interactive project-card";

        const banner = document.createElement("div");
        banner.className = "project-banner nexus-grid-bg";

        const topRow = document.createElement("div");
        topRow.style.cssText =
          "display:flex;justify-content:space-between;align-items:center;gap:0.5rem;";

        const catBadge = document.createElement("span");
        catBadge.className = "badge-chip";
        catBadge.style.cssText =
          "color:var(--accent-cyan);border-color:rgba(57,221,245,0.35);font-size:0.7rem;";
        catBadge.textContent = proj.category;

        const statusBadge = document.createElement("span");
        statusBadge.className = "badge-chip";
        statusBadge.style.fontSize = "0.68rem";
        statusBadge.textContent = proj.status;

        topRow.appendChild(catBadge);
        topRow.appendChild(statusBadge);

        const stackPreview = document.createElement("div");
        const stackLabel = document.createElement("p");
        stackLabel.className = "mono-tech";
        stackLabel.style.cssText =
          "font-size:0.65rem;letter-spacing:0.16em;text-transform:uppercase;color:var(--text-muted);";
        stackLabel.textContent = "Primary Stack";

        const stackLine = document.createElement("p");
        stackLine.style.cssText =
          "margin-top:0.2rem;font-size:0.85rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
        stackLine.textContent = proj.tech.slice(0, 4).join(" · ");

        stackPreview.appendChild(stackLabel);
        stackPreview.appendChild(stackLine);

        banner.appendChild(topRow);
        banner.appendChild(stackPreview);

        const body = document.createElement("div");
        body.className = "project-body";

        const headingRow = document.createElement("div");
        headingRow.style.cssText =
          "display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;";

        const h3 = document.createElement("h3");
        h3.style.cssText = "font-size:1.08rem;font-weight:700;";
        const titleLink = document.createElement("a");
        titleLink.href = "projects/" + proj.slug + ".html";
        titleLink.textContent = proj.title;
        h3.appendChild(titleLink);
        headingRow.appendChild(h3);

        if (proj.featured) {
          const feat = document.createElement("span");
          feat.className = "badge-chip";
          feat.style.cssText =
            "color:#c4b5fd;border-color:rgba(146,112,255,0.35);font-size:0.65rem;flex-shrink:0;";
          feat.textContent = "Featured";
          headingRow.appendChild(feat);
        }

        const summary = document.createElement("p");
        summary.style.cssText =
          "margin-top:0.625rem;font-size:0.85rem;color:var(--text-muted);";
        summary.textContent = proj.summary;

        body.appendChild(headingRow);
        body.appendChild(summary);

        if (proj.note) {
          const noteEl = document.createElement("p");
          noteEl.className = "sub-card";
          noteEl.style.cssText =
            "margin-top:0.75rem;padding:0.45rem 0.75rem;font-size:0.74rem;color:var(--text-muted);";
          noteEl.textContent = proj.note;
          body.appendChild(noteEl);
        }

        const techUl = document.createElement("ul");
        techUl.className = "tech-pill-list";
        techUl.style.marginTop = "1rem";
        proj.tech.slice(0, 5).forEach(function (t) {
          const li = document.createElement("li");
          li.className = "tech-pill";
          li.style.fontSize = "0.7rem";
          li.textContent = t;
          techUl.appendChild(li);
        });
        body.appendChild(techUl);

        const footer = document.createElement("div");
        footer.className = "project-footer";
        footer.style.cssText =
          "display:flex;flex-direction:column;gap:0.65rem;align-items:flex-start;";

        const linkStrip = document.createElement("div");
        linkStrip.style.cssText = "display:flex;flex-wrap:wrap;gap:0.5rem;";
        if (proj.liveDemoUrl) {
          const demoA = document.createElement("a");
          demoA.href = proj.liveDemoUrl;
          demoA.target = "_blank";
          demoA.rel = "noopener noreferrer";
          demoA.className = "btn btn-nav";
          demoA.textContent = proj.liveDemoUrl.includes("github.io")
            ? "GitHub Pages Demo"
            : proj.liveDemoUrl.includes("vercel.app")
              ? "Vercel Live Demo"
              : "Live Demo";
          linkStrip.appendChild(demoA);
        }
        if (proj.githubUrl) {
          const gitA = document.createElement("a");
          gitA.href = proj.githubUrl;
          gitA.target = "_blank";
          gitA.rel = "noopener noreferrer";
          gitA.className = "btn btn-violet";
          gitA.style.cssText =
            "min-height:36px;padding:0.4rem 0.75rem;font-size:0.75rem;";
          gitA.textContent = "GitHub Repository";
          linkStrip.appendChild(gitA);
        }
        if (linkStrip.childElementCount > 0) {
          footer.appendChild(linkStrip);
        }

        const bottomRow = document.createElement("div");
        bottomRow.style.cssText =
          "width:100%;display:flex;justify-content:space-between;align-items:center;gap:0.5rem;";
        const caseLink = document.createElement("a");
        caseLink.href = "projects/" + proj.slug + ".html";
        caseLink.style.cssText =
          "font-size:0.78rem;font-weight:600;color:var(--accent-cyan);";
        caseLink.textContent = "View Case Study →";
        bottomRow.appendChild(caseLink);

        if (!proj.liveDemoUrl && !proj.githubUrl) {
          const readySpan = document.createElement("span");
          readySpan.className = "mono-tech";
          readySpan.style.cssText = "font-size:0.66rem;color:var(--text-muted);";
          readySpan.textContent = "GitHub Pages / Vercel Ready";
          bottomRow.appendChild(readySpan);
        }

        footer.appendChild(bottomRow);
        body.appendChild(footer);
        article.appendChild(banner);
        article.appendChild(body);
        projectsGridEl.appendChild(article);
      });
    }

    if (resetProjectBtn) {
      resetProjectBtn.addEventListener("click", function () {
        activeProjectFilter = "All";
        renderProjectFilters();
        renderProjects();
      });
    }

    renderProjectFilters();
    renderProjects();
  }

  // 4B. Render Internships Section & Reusable MEGA Document Preview
  function openCareerMegaPreview(opts) {
    if (!libDialog || !libDialogStage) return;
    const apiBase = ((data && data.libraryApiBase) || "").replace(/\/+$/, "");
    if (libDialogTitle) libDialogTitle.textContent = opts.title;
    if (libDialogMeta) libDialogMeta.textContent = opts.subtitle || "Verified File";
    if (libDialogMega) libDialogMega.hidden = true;
    libDialogStage.innerHTML = "";

    if (!apiBase) {
      if (libDialogDownload) libDialogDownload.hidden = true;
      const p = document.createElement("p");
      p.style.cssText =
        "padding:1.5rem;text-align:center;font-size:0.85rem;color:var(--text-muted);";
      p.textContent =
        "Document preview requires the portfolio server API (/api/mega-asset). Mapped file: " +
        opts.fileName;
      libDialogStage.appendChild(p);
      if (typeof libDialog.showModal === "function") libDialog.showModal();
      return;
    }

    const previewUrl =
      apiBase +
      "/api/mega-asset?nodeId=" +
      encodeURIComponent(opts.nodeId) +
      "&mode=preview";
    const downloadUrl =
      apiBase +
      "/api/mega-asset?nodeId=" +
      encodeURIComponent(opts.nodeId) +
      "&mode=download";
    if (libDialogDownload) {
      libDialogDownload.hidden = false;
      libDialogDownload.href = downloadUrl;
      libDialogDownload.setAttribute("download", opts.fileName);
    }

    if (opts.previewKind === "image") {
      const img = document.createElement("img");
      img.src = previewUrl;
      img.alt = opts.title;
      img.style.cssText =
        "max-height:60vh;max-width:100%;margin-inline:auto;display:block;border-radius:0.5rem;";
      libDialogStage.appendChild(img);
    } else if (opts.previewKind === "pdf") {
      const iframe = document.createElement("iframe");
      iframe.src = previewUrl;
      iframe.title = opts.title;
      iframe.style.cssText =
        "width:100%;height:60vh;border:1px solid var(--border-subtle);border-radius:0.5rem;";
      libDialogStage.appendChild(iframe);
    }
    if (typeof libDialog.showModal === "function") libDialog.showModal();
  }

  if (libDialogClose && libDialog) {
    libDialogClose.addEventListener("click", function () {
      libDialog.close();
    });
  }

  const internshipsGridEl = document.getElementById("internships-grid");
  if (internshipsGridEl && data && Array.isArray(data.internships)) {
    internshipsGridEl.innerHTML = "";
    data.internships.forEach(function (intern) {
      const card = document.createElement("article");
      card.className = "nexus-card nexus-card-interactive card-pad";
      card.style.cssText =
        "display:flex;flex-direction:column;justify-content:space-between;gap:1.1rem;";

      const top = document.createElement("div");
      const metaRow = document.createElement("div");
      metaRow.style.cssText =
        "display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem;";
      const slotChip = document.createElement("span");
      slotChip.className = "badge-chip";
      slotChip.style.cssText =
        "color:var(--accent-cyan);border-color:rgba(57,221,245,0.35);font-weight:600;";
      slotChip.textContent = intern.slotLabel;
      const periodChip = document.createElement("span");
      periodChip.className = "badge-chip";
      periodChip.textContent = intern.period;
      metaRow.appendChild(slotChip);
      metaRow.appendChild(periodChip);

      const org = document.createElement("h3");
      org.style.cssText = "margin-top:0.85rem;font-size:1.125rem;font-weight:700;";
      org.textContent = intern.organization;

      const role = document.createElement("p");
      role.style.cssText = "margin-top:0.2rem;font-size:0.875rem;font-weight:500;color:var(--accent-cyan);";
      role.textContent = intern.roleTitle + (intern.locationMode ? " · " + intern.locationMode : "");

      const desc = document.createElement("p");
      desc.style.cssText = "margin-top:0.65rem;font-size:0.84rem;color:var(--text-muted);";
      desc.textContent = intern.description;

      top.appendChild(metaRow);
      top.appendChild(org);
      top.appendChild(role);
      top.appendChild(desc);

      if (intern.deliverable) {
        const deliv = document.createElement("div");
        deliv.className = "sub-card";
        deliv.style.cssText =
          "margin-top:0.8rem;border-color:rgba(57,221,245,0.2);background:rgba(57,221,245,0.05);font-size:0.78rem;";
        deliv.textContent = "Deliverable: " + intern.deliverable;
        top.appendChild(deliv);
      }

      if (Array.isArray(intern.supportingDocs) && intern.supportingDocs.length > 0) {
        const docsWrap = document.createElement("div");
        docsWrap.style.cssText =
          "margin-top:0.9rem;padding-top:0.75rem;border-top:1px solid var(--border-subtle);";
        const docsTitle = document.createElement("p");
        docsTitle.className = "mono-tech";
        docsTitle.style.cssText = "font-size:0.68rem;text-transform:uppercase;color:var(--text-muted);margin-bottom:0.5rem;";
        docsTitle.textContent = "Supporting Documents";
        docsWrap.appendChild(docsTitle);

        const docList = document.createElement("div");
        docList.style.cssText = "display:flex;flex-wrap:wrap;gap:0.4rem;";
        intern.supportingDocs.forEach(function (d) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "filter-btn";
          btn.textContent = d.docType;
          btn.addEventListener("click", function () {
            openCareerMegaPreview({
              title: d.title,
              subtitle: intern.organization,
              nodeId: d.nodeId,
              fileName: d.fileName,
              previewKind: d.previewKind,
            });
          });
          docList.appendChild(btn);
        });
        docsWrap.appendChild(docList);
        top.appendChild(docsWrap);
      }

      const actions = document.createElement("div");
      actions.style.cssText =
        "display:flex;flex-wrap:wrap;gap:0.5rem;padding-top:0.85rem;border-top:1px solid var(--border-subtle);";
      const viewBtn = document.createElement("button");
      viewBtn.type = "button";
      viewBtn.className = "btn btn-nav";
      viewBtn.textContent = "View Certificate";
      viewBtn.addEventListener("click", function () {
        openCareerMegaPreview({
          title: intern.organization + " — Certificate",
          subtitle: intern.slotLabel,
          nodeId: intern.certificateNodeId,
          fileName: intern.certificateFileName,
          previewKind: "pdf",
        });
      });
      actions.appendChild(viewBtn);

      const apiBase = ((data && data.libraryApiBase) || "").replace(/\/+$/, "");
      if (apiBase) {
        const dlBtn = document.createElement("a");
        dlBtn.href =
          apiBase +
          "/api/mega-asset?nodeId=" +
          encodeURIComponent(intern.certificateNodeId) +
          "&mode=download";
        dlBtn.setAttribute("download", intern.certificateFileName);
        dlBtn.className = "btn btn-secondary";
        dlBtn.style.cssText = "min-height:36px;padding:0.4rem 0.75rem;font-size:0.75rem;";
        dlBtn.textContent = "Download";
        actions.appendChild(dlBtn);
      }

      card.appendChild(top);
      card.appendChild(actions);
      internshipsGridEl.appendChild(card);
    });
  }

  // 5. Certifications Search Toggle, Brand Categorization & Full-Card Click
  const certSearchToggle = document.getElementById("cert-search-toggle");
  const certSearchBox = document.getElementById("cert-search-box");
  const certSearchClose = document.getElementById("cert-search-close");
  const certSearchEl = document.getElementById("cert-search-input");
  const certProvidersEl = document.getElementById("cert-provider-filters");
  const certGridEl = document.getElementById("certifications-grid");
  const certEmptyEl = document.getElementById("certifications-empty");
  const resetCertBtn = document.getElementById("reset-cert-filter");

  function certBucket(provider) {
    const p = (provider || "").toLowerCase();
    if (p.includes("infosys")) return "Infosys";
    if (p.includes("oracle")) return "Oracle";
    if (p.includes("naan")) return "Naan Mudhalvan";
    if (p.includes("mongo")) return "MongoDB";
    return "Others";
  }

  function certLogoPath(cert) {
    const p = (cert.provider || "").toLowerCase();
    const t = (cert.title || "").toLowerCase();
    if (p.includes("infosys")) return "assets/logos/infosys.svg";
    if (p.includes("oracle")) return "assets/logos/oracle.svg";
    if (p.includes("naan")) return t.includes("cambridge") ? "assets/logos/cambridge.png" : "assets/logos/naan-mudhalvan.png";
    if (p.includes("mongo")) return "assets/logos/mongodb.svg";
    if (p.includes("hubspot")) return "assets/logos/hubspot.svg";
    if (p.includes("besant")) return "assets/logos/besant-technologies.png";
    return "assets/logos/tn-govt.png";
  }

  if (certGridEl && certProvidersEl && data) {
    const providerList = ["All", "Infosys", "Oracle", "Naan Mudhalvan", "MongoDB", "Others"].filter(function (b) {
      return b === "All" || data.certifications.some(function (c) { return certBucket(c.provider) === b; });
    });
    let selectedProvider = "All";
    let searchTerm = "";

    function renderCertFilters() {
      certProvidersEl.innerHTML = "";
      providerList.forEach(function (provider) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "filter-btn";
        btn.setAttribute("aria-pressed", String(selectedProvider === provider));
        btn.textContent = provider;
        btn.addEventListener("click", function () {
          selectedProvider = provider;
          renderCertFilters();
          renderCerts();
        });
        certProvidersEl.appendChild(btn);
      });
    }

    function renderCerts() {
      const q = searchTerm.trim().toLowerCase();
      const filtered = data.certifications.filter(function (c) {
        const provMatch =
          selectedProvider === "All" || certBucket(c.provider) === selectedProvider;
        if (!provMatch) return false;
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          c.provider.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.date.toLowerCase().includes(q)
        );
      });

      certGridEl.innerHTML = "";
      if (certEmptyEl) certEmptyEl.hidden = filtered.length > 0;

      filtered.forEach(function (c) {
        const card = document.createElement("article");
        card.className = "nexus-card nexus-card-interactive card-pad";
        card.setAttribute("role", "button");
        card.setAttribute("tabindex", "0");
        card.style.cssText =
          "position:relative;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;justify-content:space-between;gap:1rem;";
        const openThis = function () {
          openCareerMegaPreview({
            title: c.title,
            subtitle: c.provider,
            nodeId: c.nodeId,
            fileName: c.fileName,
            previewKind: c.previewKind,
          });
        };
        card.addEventListener("click", openThis);
        card.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            openThis();
          }
        });

        const wm = document.createElement("img");
        wm.src = certLogoPath(c);
        wm.alt = "";
        wm.setAttribute("aria-hidden", "true");
        wm.style.cssText =
          "position:absolute;right:0.75rem;bottom:0.75rem;max-width:7.5rem;max-height:4.5rem;object-fit:contain;opacity:0.15;pointer-events:none;";
        card.appendChild(wm);

        const top = document.createElement("div");
        top.style.cssText = "position:relative;z-index:2;";

        const prov = document.createElement("p");
        prov.className = "mono-tech";
        prov.style.cssText =
          "font-size:0.68rem;text-transform:uppercase;letter-spacing:0.14em;color:var(--accent-cyan);";
        prov.textContent = c.provider;

        const title = document.createElement("h3");
        title.style.cssText = "margin-top:0.55rem;font-size:0.95rem;font-weight:700;";
        title.textContent = c.title;

        top.appendChild(prov);
        top.appendChild(title);

        const bottom = document.createElement("div");
        bottom.className = "mono-tech";
        bottom.style.cssText =
          "position:relative;z-index:2;padding-top:0.75rem;border-top:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:0.5rem;font-size:0.72rem;color:var(--text-muted);";
        const dateSpan = document.createElement("span");
        dateSpan.textContent = c.date;
        bottom.appendChild(dateSpan);

        card.appendChild(top);
        card.appendChild(bottom);
        certGridEl.appendChild(card);
      });
    }

    if (certSearchToggle && certSearchBox) {
      certSearchToggle.addEventListener("click", function () {
        const opening = certSearchBox.hidden;
        certSearchBox.hidden = !opening;
        certSearchToggle.setAttribute("aria-expanded", String(opening));
        if (opening && certSearchEl) certSearchEl.focus();
      });
    }
    if (certSearchClose && certSearchBox) {
      certSearchClose.addEventListener("click", function () {
        certSearchBox.hidden = true;
        if (certSearchToggle) certSearchToggle.setAttribute("aria-expanded", "false");
        searchTerm = "";
        if (certSearchEl) certSearchEl.value = "";
        renderCerts();
      });
    }

    if (certSearchEl) {
      certSearchEl.addEventListener("input", function (e) {
        searchTerm = e.target.value || "";
        renderCerts();
      });
    }

    if (resetCertBtn) {
      resetCertBtn.addEventListener("click", function () {
        selectedProvider = "All";
        searchTerm = "";
        if (certSearchEl) certSearchEl.value = "";
        renderCertFilters();
        renderCerts();
      });
    }

    renderCertFilters();
    renderCerts();
  }

  // 6. Scroll Reveal Observer
  const revealNodes = document.querySelectorAll(".reveal");
  if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
    revealNodes.forEach(function (node) {
      node.classList.add("is-visible");
    });
  } else {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    revealNodes.forEach(function (node) {
      observer.observe(node);
    });
  }

  // 7. Lightweight 3D Portrait Parallax & Ambient Particle Canvas (Desktop/Tablet)
  const stageEl = document.getElementById("portrait-stage");
  const card3dEl = document.getElementById("portrait-card-3d");
  const canvasEl = document.getElementById("portrait-particles-canvas");

  if (
    stageEl &&
    card3dEl &&
    !prefersReducedMotion &&
    window.innerWidth >= 768
  ) {
    stageEl.addEventListener(
      "pointermove",
      function (e) {
        const rect = stageEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        card3dEl.style.setProperty("--tilt-y", (nx * 10).toFixed(2) + "deg");
        card3dEl.style.setProperty("--tilt-x", (-ny * 8).toFixed(2) + "deg");
      },
      { passive: true }
    );

    stageEl.addEventListener("pointerleave", function () {
      card3dEl.style.setProperty("--tilt-y", "0deg");
      card3dEl.style.setProperty("--tilt-x", "0deg");
    });
  }

  if (
    canvasEl &&
    !prefersReducedMotion &&
    window.innerWidth >= 768 &&
    typeof canvasEl.getContext === "function"
  ) {
    const ctx = canvasEl.getContext("2d");
    if (ctx) {
      let w = (canvasEl.width = stageEl ? stageEl.clientWidth : 400);
      let h = (canvasEl.height = stageEl ? stageEl.clientHeight : 500);
      const pts = Array.from({ length: 24 }, function (_, i) {
        return {
          x: ((i * 53) % w),
          y: ((i * 79) % h),
          r: (i % 3) + 1,
          vy: 0.18 + (i % 4) * 0.08,
          cyan: i % 2 === 0,
        };
      });

      let visible = true;
      if (typeof IntersectionObserver !== "undefined" && stageEl) {
        const obs = new IntersectionObserver(function (entries) {
          visible = entries[0] ? entries[0].isIntersecting : true;
        });
        obs.observe(stageEl);
      }

      function draw() {
        window.requestAnimationFrame(draw);
        if (!visible) return;
        ctx.clearRect(0, 0, w, h);
        pts.forEach(function (p) {
          p.y -= p.vy;
          if (p.y < -10) p.y = h + 10;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.cyan
            ? "rgba(57, 221, 245, 0.35)"
            : "rgba(146, 112, 255, 0.35)";
          ctx.fill();
        });
      }
      draw();
    }
  }

  // 8. Validated Contact Form (Static HTML5 Mode)
  const contactForm = document.getElementById("contact-form");
  const feedbackEl = document.getElementById("contact-feedback");

  if (contactForm && feedbackEl) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      feedbackEl.hidden = true;
      feedbackEl.className = "alert-box";

      const name = String(document.getElementById("contact-name").value || "").trim();
      const email = String(document.getElementById("contact-email").value || "").trim();
      const subject = String(document.getElementById("contact-subject").value || "").trim();
      const message = String(document.getElementById("contact-message").value || "").trim();
      const honeypot = String(document.getElementById("html5-honeypot").value || "").trim();

      if (honeypot.length > 0) {
        return;
      }

      if (name.length < 2) {
        feedbackEl.classList.add("alert-error");
        feedbackEl.textContent = "Please enter your name (at least 2 characters).";
        feedbackEl.hidden = false;
        return;
      }
      if (!email.includes("@") || !email.includes(".")) {
        feedbackEl.classList.add("alert-error");
        feedbackEl.textContent = "Please enter a valid email address.";
        feedbackEl.hidden = false;
        return;
      }
      if (subject.length < 3) {
        feedbackEl.classList.add("alert-error");
        feedbackEl.textContent = "Please enter a subject (at least 3 characters).";
        feedbackEl.hidden = false;
        return;
      }
      if (message.length < 10) {
        feedbackEl.classList.add("alert-error");
        feedbackEl.textContent = "Please enter a message of at least 10 characters.";
        feedbackEl.hidden = false;
        return;
      }

      const targetEmail = data?.profile?.email || "prasanthgokul736@gmail.com";
      const mailto =
        "mailto:" +
        encodeURIComponent(targetEmail) +
        "?subject=" +
        encodeURIComponent("[GOKULPRASANTH S Portfolio] " + subject) +
        "&body=" +
        encodeURIComponent(
          "From: " + name + " <" + email + ">\n\n" + message
        );

      feedbackEl.classList.add("alert-success");
      feedbackEl.textContent = "Validation passed. ";
      const mailLink = document.createElement("a");
      mailLink.href = mailto;
      mailLink.style.cssText = "text-decoration:underline;font-weight:600;";
      mailLink.textContent = "Open pre-filled email to " + targetEmail;
      feedbackEl.appendChild(mailLink);
      feedbackEl.hidden = false;
    });
  }
})();
