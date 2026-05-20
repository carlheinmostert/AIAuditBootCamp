/* =====================================================================
   AI Audit Boot Camp · Methodology Portal · v0.1
   Vanilla JS — sidebar nav, pane switching, markdown rendering.
   Markdown source is inlined into the page as <script type="text/markdown" data-key="...">
   blocks to side-step Safari's file:// fetch() CORS restriction.
   ===================================================================== */

(function () {
  'use strict';

  // ------------------------------------------------------------------
  // Pane switching
  // ------------------------------------------------------------------

  function activatePane(paneId) {
    document.querySelectorAll('.pane').forEach(function (el) {
      el.classList.remove('active');
    });
    document.querySelectorAll('.nav-link').forEach(function (el) {
      el.classList.remove('active');
    });

    var pane = document.getElementById('pane-' + paneId);
    var link = document.querySelector('.nav-link[data-pane="' + paneId + '"]');
    if (pane) pane.classList.add('active');
    if (link) link.classList.add('active');

    // Lazy-render markdown into the pane the first time it's shown
    if (pane && pane.dataset.markdownKey && !pane.dataset.rendered) {
      renderMarkdownInto(pane, pane.dataset.markdownKey);
      pane.dataset.rendered = 'true';
    }

    // Scroll content to top
    var content = document.querySelector('.content');
    if (content) content.scrollTop = 0;

    // Update URL hash (no scroll)
    if (history.replaceState) {
      history.replaceState(null, '', '#' + paneId);
    }
  }

  function renderMarkdownInto(pane, key) {
    var src = document.querySelector('script[type="text/markdown"][data-key="' + key + '"]');
    var target = pane.querySelector('.markdown-body');
    if (!src || !target) {
      if (target) target.innerHTML = '<p class="loading">Source not found for: ' + key + '</p>';
      return;
    }
    var raw = src.textContent || '';
    // Strip YAML front-matter if present (between leading --- and next ---)
    raw = raw.replace(/^---[\s\S]*?\n---\s*\n/, '');
    if (typeof marked !== 'undefined') {
      // marked v4+ uses marked.parse; older uses marked()
      var html = (typeof marked.parse === 'function')
        ? marked.parse(raw)
        : marked(raw);
      target.innerHTML = html;
    } else {
      // Graceful fallback: show raw markdown in a <pre>
      target.innerHTML = '<pre>' + raw.replace(/</g, '&lt;') + '</pre>';
    }
  }

  // ------------------------------------------------------------------
  // Wire up nav clicks
  // ------------------------------------------------------------------

  document.addEventListener('click', function (e) {
    var link = e.target.closest('.nav-link');
    if (!link) return;
    e.preventDefault();
    var pane = link.getAttribute('data-pane');
    if (pane) activatePane(pane);
  });

  // ------------------------------------------------------------------
  // Initial activation (from hash, else default)
  // ------------------------------------------------------------------

  function init() {
    var hash = (window.location.hash || '').replace('#', '');
    var defaultPane = 'overview';
    var valid = hash && document.querySelector('.nav-link[data-pane="' + hash + '"]');
    activatePane(valid ? hash : defaultPane);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ------------------------------------------------------------------
  // Sidebar collapse/expand (session-only, in-memory)
  // ------------------------------------------------------------------

  function wireSidebarToggle() {
    var sidebar = document.getElementById('sidebar');
    var btn = document.getElementById('sidebar-toggle');
    if (!sidebar || !btn) return;
    btn.addEventListener('click', function () {
      var collapsed = sidebar.classList.toggle('collapsed');
      btn.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
      btn.setAttribute('title', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
      // Let the Data Navigator know the canvas width may have changed
      window.dispatchEvent(new Event('resize'));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireSidebarToggle);
  } else {
    wireSidebarToggle();
  }
})();

/* =====================================================================
   Data Navigator
   Interactive, table-based explorer of the live Supabase schema.
   ===================================================================== */

(function () {
  'use strict';

  // --- Supabase client ---
  // Anon key is read-only and safe to embed in browser JS; it's the
  // standard Supabase publishable key.
  var SUPABASE_URL = 'https://nyetowbhkdchxkpalpmy.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im55ZXRvd2Joa2RjaHhrcGFscG15Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkxOTExMDUsImV4cCI6MjA5NDc2NzEwNX0.e_QEfemn4FxSWPfPScCTGVr1bEe_Oh9CFqBGO53BkV0';

  var supabaseClient = null;
  function getSupabase() {
    if (supabaseClient) return supabaseClient;
    if (!window.supabase || !window.supabase.createClient) {
      console.warn('Supabase JS client not loaded — Data Navigator will be unable to fetch data.');
      return null;
    }
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return supabaseClient;
  }

  // --- Schema descriptor: all 27 tables ---
  // Each entry: {
  //   pk:               primary key column name
  //   columns:          ordered list of columns to render in the table card
  //                     (selecting a sensible subset for readability — JSONB and long
  //                      text fields are surfaced via JSONB cells or truncation)
  //   foreignKeys:      [{ column, references: '<table>.<col>' }, ...]   forward FKs
  //   reverseRelationships: [{ name, via: '<childTable>.<fk_col>' }, ...]  reverse FKs
  //   jsonbColumns:     list of JSONB-typed columns (rendered collapsibly)
  //   orderBy:          column to ORDER BY (asc) on initial fetch — usually pk
  //   defaultLimit:     row limit for unfiltered fetches
  // }
  // }

  var schema = {
    // ---- Master layer (12) --------------------------------------------------
    methodology_versions: {
      pk: 'version',
      columns: ['version', 'released_at', 'summary', 'supersedes'],
      titleTemplate: '${version}',
      foreignKeys: [
        { column: 'supersedes', references: 'methodology_versions.version' }
      ],
      orderBy: 'released_at',
      defaultLimit: 50
    },
    skill_versions: {
      pk: 'id',
      columns: ['id', 'skill_name', 'version', 'model_used', 'methodology_version'],
      titleTemplate: '${skill_name}@${version}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      orderBy: 'skill_name',
      defaultLimit: 50
    },
    master_data_versions: {
      pk: 'id',
      columns: ['id', 'snapshot_at', 'table_name', 'row_count', 'methodology_version'],
      titleTemplate: '${table_name} @ ${snapshot_at}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      orderBy: 'snapshot_at',
      defaultLimit: 50
    },
    analogue_library: {
      pk: 'al_id',
      columns: ['al_id', 'risk_class', 'title', 'description', 'methodology_version'],
      titleTemplate: '${al_id} — ${title}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'tangible_analogues', via: 'tangible_analogues.al_id' },
        { name: 'client_analogue_sets', via: 'client_analogue_sets.al_id' },
        { name: 'risk_registers', via: 'risk_registers.source_al_id' }
      ],
      orderBy: 'al_id',
      defaultLimit: 50
    },
    tangible_analogues: {
      pk: 'id',
      columns: ['id', 'al_id', 'title', 'tags', 'description', 'methodology_version'],
      titleTemplate: '${title}',
      foreignKeys: [
        { column: 'al_id', references: 'analogue_library.al_id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'risk_registers', via: 'risk_registers.source_tangible_id' }
      ],
      jsonbColumns: ['tags'],
      orderBy: 'al_id',
      defaultLimit: 50
    },
    mitigation_maturity_levels: {
      pk: 'level_id',
      columns: ['level_id', 'name', 'description', 'criteria', 'methodology_version'],
      titleTemplate: '${level_id} — ${name}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'solutions_inventory', via: 'solutions_inventory.maturity_level' }
      ],
      orderBy: 'level_id',
      defaultLimit: 50
    },
    solutions_inventory: {
      pk: 'm_id',
      columns: ['m_id', 'title', 'category', 'maturity_level', 'min_tier', 'description', 'methodology_version'],
      titleTemplate: '${m_id} — ${title}',
      foreignKeys: [
        { column: 'maturity_level', references: 'mitigation_maturity_levels.level_id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'mitigation_selections', via: 'mitigation_selections.m_id' }
      ],
      orderBy: 'm_id',
      defaultLimit: 50
    },
    regulations_library: {
      pk: 'reg_id',
      columns: ['reg_id', 'jurisdiction', 'industry', 'regulator', 'regulation_name', 'source_type', 'methodology_version'],
      titleTemplate: '${regulation_name}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'obligations_mappings', via: 'obligations_mappings.source_reg_id' }
      ],
      orderBy: 'reg_id',
      defaultLimit: 50
    },
    vocabulary_library: {
      pk: 'pattern_id',
      columns: ['pattern_id', 'layer', 'pattern_type', 'pattern', 'generic_or_client', 'methodology_version'],
      titleTemplate: '${pattern_id}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      orderBy: 'pattern_id',
      defaultLimit: 50
    },
    in_scope_tools_catalogue: {
      pk: 'tool_id',
      columns: ['tool_id', 'vendor', 'product_name', 'edition', 'candidate_or_anti_candidate', 'capability_summary', 'methodology_version'],
      titleTemplate: '${vendor} — ${product_name}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'use_case_inventories', via: 'use_case_inventories.in_scope_tool_id' }
      ],
      orderBy: 'tool_id',
      defaultLimit: 50
    },
    data_classes_library: {
      pk: 'class_id',
      columns: ['class_id', 'name', 'description', 'default_handling', 'methodology_version'],
      titleTemplate: '${class_id} — ${name}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'data_sensitivity_matrices', via: 'data_sensitivity_matrices.data_class_id' }
      ],
      jsonbColumns: ['default_handling'],
      orderBy: 'class_id',
      defaultLimit: 50
    },
    use_case_templates: {
      pk: 'template_id',
      columns: ['template_id', 'industry', 'title', 'description', 'methodology_version'],
      titleTemplate: '${template_id} — ${title}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'use_case_inventories', via: 'use_case_inventories.template_id' }
      ],
      orderBy: 'template_id',
      defaultLimit: 50
    },

    // ---- Engagement layer (13) ---------------------------------------------
    engagements: {
      pk: 'id',
      columns: ['id', 'client_name', 'sku', 'firm_size_profile', 'status', 'started_at', 'methodology_version'],
      titleTemplate: '${client_name}',
      foreignKeys: [
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'client_profiles', via: 'client_profiles.engagement_id' },
        { name: 'engagement_snapshots', via: 'engagement_snapshots.engagement_id' },
        { name: 'client_analogue_sets', via: 'client_analogue_sets.engagement_id' },
        { name: 'use_case_inventories', via: 'use_case_inventories.engagement_id' },
        { name: 'risk_registers', via: 'risk_registers.engagement_id' },
        { name: 'obligations_mappings', via: 'obligations_mappings.engagement_id' },
        { name: 'data_sensitivity_matrices', via: 'data_sensitivity_matrices.engagement_id' },
        { name: 'pipeline_specs', via: 'pipeline_specs.engagement_id' },
        { name: 'plan_documents', via: 'plan_documents.engagement_id' },
        { name: 'validation_interviews', via: 'validation_interviews.engagement_id' },
        { name: 'clearance_records', via: 'clearance_records.engagement_id' },
        { name: 'audit_trail', via: 'audit_trail.engagement_id' }
      ],
      orderBy: 'started_at',
      defaultLimit: 50
    },
    client_profiles: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'industry', 'sub_vertical', 'headcount', 'tech_stack', 'methodology_version'],
      titleTemplate: '${industry} · ${sub_vertical} · ${headcount}-headcount',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      jsonbColumns: ['tech_stack', 'existing_artifacts'],
      orderBy: 'engagement_id',
      defaultLimit: 50
    },
    engagement_snapshots: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'locked_at', 'snapshot', 'methodology_version'],
      titleTemplate: 'locked ${locked_at}',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      jsonbColumns: ['snapshot'],
      orderBy: 'locked_at',
      defaultLimit: 50
    },
    client_analogue_sets: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'al_id', 'client_specific_additions', 'methodology_version'],
      titleTemplate: '${al_id}',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'al_id', references: 'analogue_library.al_id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      jsonbColumns: ['client_specific_additions'],
      orderBy: 'engagement_id',
      defaultLimit: 50
    },
    use_case_inventories: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'use_case_id', 'template_id', 'title', 'in_scope_tool_id', 'methodology_version'],
      titleTemplate: '${use_case_id} — ${title}',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'template_id', references: 'use_case_templates.template_id' },
        { column: 'in_scope_tool_id', references: 'in_scope_tools_catalogue.tool_id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'use_case_verdicts', via: 'use_case_verdicts.use_case_inventory_id' }
      ],
      orderBy: 'engagement_id',
      defaultLimit: 50
    },
    risk_registers: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'risk_id', 'title', 'source_al_id', 'source_tangible_id', 'likelihood', 'impact', 'methodology_version'],
      titleTemplate: '${risk_id} — ${title}',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'source_al_id', references: 'analogue_library.al_id' },
        { column: 'source_tangible_id', references: 'tangible_analogues.id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'mitigation_selections', via: 'mitigation_selections.risk_register_id' }
      ],
      orderBy: 'engagement_id',
      defaultLimit: 50
    },
    mitigation_selections: {
      pk: 'id',
      columns: ['id', 'risk_register_id', 'm_id', 'calibration', 'implementation_target', 'methodology_version'],
      titleTemplate: '${m_id} (risk ${risk_register_id})',
      foreignKeys: [
        { column: 'risk_register_id', references: 'risk_registers.id' },
        { column: 'm_id', references: 'solutions_inventory.m_id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      jsonbColumns: ['calibration'],
      orderBy: 'risk_register_id',
      defaultLimit: 50
    },
    obligations_mappings: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'obligation_source', 'source_reg_id', 'obligation_text', 'action', 'status', 'methodology_version'],
      titleTemplate: '${obligation_text}',
      titleMaxLength: 60,
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'source_reg_id', references: 'regulations_library.reg_id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      orderBy: 'engagement_id',
      defaultLimit: 50
    },
    data_sensitivity_matrices: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'data_inventory_entry', 'data_class_id', 'notes', 'methodology_version'],
      titleTemplate: '${data_inventory_entry} → ${data_class_id}',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'data_class_id', references: 'data_classes_library.class_id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      orderBy: 'engagement_id',
      defaultLimit: 50
    },
    pipeline_specs: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'pattern', 'deployment_target', 'vocabulary_subset', 'detection_layers', 'methodology_version'],
      titleTemplate: '${pattern} @ ${deployment_target}',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      jsonbColumns: ['vocabulary_subset', 'detection_layers'],
      orderBy: 'engagement_id',
      defaultLimit: 50
    },
    use_case_verdicts: {
      pk: 'id',
      columns: ['id', 'use_case_inventory_id', 'verdict', 'rationale_chain', 'methodology_version'],
      titleTemplate: '${use_case_inventory_id} — ${verdict}',
      foreignKeys: [
        { column: 'use_case_inventory_id', references: 'use_case_inventories.id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      jsonbColumns: ['rationale_chain'],
      orderBy: 'use_case_inventory_id',
      defaultLimit: 50
    },
    plan_documents: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'version', 'status', 'sealed_at', 'methodology_version'],
      titleTemplate: 'v${version} (${status})',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      reverseRelationships: [
        { name: 'validation_interviews', via: 'validation_interviews.plan_document_id' },
        { name: 'clearance_records', via: 'clearance_records.plan_document_id' }
      ],
      orderBy: 'engagement_id',
      defaultLimit: 50
    },
    validation_interviews: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'plan_document_id', 'conducted_at', 'attendees', 'feedback_items', 'methodology_version'],
      titleTemplate: '${conducted_at}',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'plan_document_id', references: 'plan_documents.id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      jsonbColumns: ['attendees', 'feedback_items'],
      orderBy: 'conducted_at',
      defaultLimit: 50
    },
    clearance_records: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'plan_document_id', 'gate_keeper_function', 'signatory_name', 'signed_at', 'methodology_version'],
      titleTemplate: '${gate_keeper_function} — ${signatory_name}',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'plan_document_id', references: 'plan_documents.id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      orderBy: 'signed_at',
      defaultLimit: 50
    },

    // ---- Audit layer (1) ----------------------------------------------------
    audit_trail: {
      pk: 'id',
      columns: ['id', 'engagement_id', 'skill_version_id', 'executed_at', 'executor', 'status', 'methodology_version'],
      titleTemplate: '${executed_at} (${executor})',
      foreignKeys: [
        { column: 'engagement_id', references: 'engagements.id' },
        { column: 'skill_version_id', references: 'skill_versions.id' },
        { column: 'master_data_version_id', references: 'master_data_versions.id' },
        { column: 'methodology_version', references: 'methodology_versions.version' }
      ],
      jsonbColumns: ['inputs_snapshot', 'outputs_snapshot'],
      orderBy: 'executed_at',
      defaultLimit: 50
    }
  };

  // List of all 27 tables for the entry-picker dropdown (deterministic order)
  var ALL_TABLES = [
    'methodology_versions', 'skill_versions', 'master_data_versions',
    'analogue_library', 'tangible_analogues',
    'mitigation_maturity_levels', 'solutions_inventory',
    'regulations_library', 'vocabulary_library', 'in_scope_tools_catalogue',
    'data_classes_library', 'use_case_templates',
    'engagements', 'client_profiles', 'engagement_snapshots',
    'client_analogue_sets', 'use_case_inventories',
    'risk_registers', 'mitigation_selections',
    'obligations_mappings', 'data_sensitivity_matrices',
    'pipeline_specs', 'use_case_verdicts',
    'plan_documents', 'validation_interviews', 'clearance_records',
    'audit_trail'
  ];

  // --- Constants ---

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var COLOUR_FK = '#1e3a8a';
  var COLOUR_REV = '#64748b';

  // High-signal keys to surface in the JSONB collapsed summary, in priority order.
  var JSONB_SUMMARY_PRIORITY = ['industry', 'regulatory_status', 'operational_pattern', 'tech_stack_signals', 'firm_size_band'];

  // --- State ---

  // dataCache: { '<entity>|<filterCol>=<filterVal>': [rows...] | { error: msg } | 'loading' }
  var dataCache = {};

  // Each open card: { id, entity, filter: {column, value}|null, sourceCardId, sourceRowId, sourceColumn, relationKind }
  var openCards = [];
  var cardCounter = 0;
  var initialised = false;
  var redrawScheduled = false;
  var entryTable = 'analogue_library';

  // Session-only grid column additions, keyed by entity name → array of column names.
  // Cleared on page reload by design.
  var sessionGridColumns = {};

  // Session-only manual column widths, keyed by entity → { colKey: widthPx }.
  // Set by auto-fit on header double-click. Cleared on page reload.
  var sessionColumnWidths = {};

  // Reverse-relationship count cache: '<entity>|<col>=<val>|<targetEntity>|<fkCol>' → number | '?' | 'loading'
  var revRelCountCache = {};

  // Current Inspector selection: { entity, row, cardId, rowId } | null
  var inspectorSelection = null;
  var inspectorVisible = true;
  // Inspector render-id — increments each populate so async count fetches can detect staleness
  var inspectorRenderId = 0;
  // Cap for auto-fit column width in pixels
  var AUTOFIT_MAX_PX = 600;
  var AUTOFIT_MIN_PX = 40;

  // --- Helpers ---

  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') n.className = attrs[k];
        else if (k === 'text') n.textContent = attrs[k];
        else if (k === 'html') n.innerHTML = attrs[k];
        else if (k.indexOf('data-') === 0) n.setAttribute(k, attrs[k]);
        else n.setAttribute(k, attrs[k]);
      });
    }
    if (children) {
      children.forEach(function (c) {
        if (c == null) return;
        if (typeof c === 'string') n.appendChild(document.createTextNode(c));
        else n.appendChild(c);
      });
    }
    return n;
  }

  function svgEl(tag, attrs) {
    var n = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    }
    return n;
  }

  function shortenId(s) {
    if (!s) return '';
    s = String(s);
    if (s.length <= 12) return s;
    return s.slice(0, 8) + '…';
  }

  function shortDate(v) {
    if (v == null) return '';
    var s = String(v);
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return s.slice(0, 10);
    return s;
  }

  // Render the title cell text per the entity's titleTemplate.
  // Returns a string; missing/null fields render as "—".
  function renderTitle(entity, row) {
    var sc = schema[entity];
    if (!sc || !sc.titleTemplate) {
      // Fallback to the primary key value
      var pkVal = sc ? row[sc.pk] : null;
      return pkVal == null ? '[no title]' : String(pkVal);
    }
    var out = sc.titleTemplate.replace(/\$\{(\w+)\}/g, function (_m, key) {
      var v = row[key];
      if (v == null || v === '') return '—';
      // Truncate long timestamptz values to date
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) return v.slice(0, 10);
      return String(v);
    });
    // Apply titleMaxLength if set (e.g. obligations_mappings → first 60 chars)
    if (sc.titleMaxLength && out.length > sc.titleMaxLength) {
      out = out.slice(0, sc.titleMaxLength) + '…';
    }
    // If all substitutions evaluated to "—", treat as a no-title row
    if (/^[—\s·\-—→\@\(\)\.]+$/.test(out)) return '[no title]';
    return out;
  }

  // Special structural column keys
  var TITLE_KEY = '__title';

  // Build the ordered list of grid columns for an entity.
  // v0.3: nav columns (forward FKs, reverse-rels) have moved to the Inspector.
  // Grid now shows only [title] + [session-added columns].
  function gridColumnsFor(entity) {
    var sc = schema[entity];
    if (!sc) return [TITLE_KEY];
    var cols = [TITLE_KEY];
    var sess = sessionGridColumns[entity] || [];
    sess.forEach(function (c) {
      if (cols.indexOf(c) === -1) cols.push(c);
    });
    return cols;
  }

  // Is a column session-added (and therefore removable)?
  function isSessionColumn(entity, col) {
    var sess = sessionGridColumns[entity] || [];
    return sess.indexOf(col) !== -1;
  }

  // Pretty header label for any grid column key
  function columnLabel(col) {
    if (col === TITLE_KEY) return 'title';
    return col;
  }

  // --- Cache key & fetch ---

  function cacheKey(entity, filter) {
    if (!filter) return entity + '|*';
    return entity + '|' + filter.column + '=' + filter.value;
  }

  // Returns one of:
  //   { state: 'loading' }
  //   { state: 'ready', rows: [...] }
  //   { state: 'error', message: '...' }
  function getRowsForCard(card) {
    var key = cacheKey(card.entity, card.filter);
    var entry = dataCache[key];
    if (entry === undefined) {
      // Kick off fetch
      dataCache[key] = { state: 'loading' };
      fetchRows(card.entity, card.filter)
        .then(function (rows) {
          dataCache[key] = { state: 'ready', rows: rows };
          renderAll();
        })
        .catch(function (err) {
          dataCache[key] = { state: 'error', message: (err && err.message) || String(err) };
          renderAll();
        });
      return dataCache[key];
    }
    return entry;
  }

  function fetchRows(entity, filter) {
    var sb = getSupabase();
    if (!sb) {
      return Promise.reject(new Error('Supabase client not loaded'));
    }
    var entitySchema = schema[entity];
    var orderBy = (entitySchema && entitySchema.orderBy) || (entitySchema && entitySchema.pk) || 'created_at';
    var limit = (entitySchema && entitySchema.defaultLimit) || 50;

    var q = sb.from(entity).select('*');
    if (filter) {
      q = q.eq(filter.column, filter.value);
    }
    // Order; fall back silently if column not present
    q = q.order(orderBy, { ascending: true, nullsFirst: false }).limit(limit);

    return q.then(function (res) {
      if (res.error) {
        // Retry without ORDER BY if it's a "column doesn't exist" issue
        if (/column .* does not exist/i.test(res.error.message || '')) {
          var q2 = sb.from(entity).select('*').limit(limit);
          if (filter) q2 = q2.eq(filter.column, filter.value);
          return q2.then(function (r2) {
            if (r2.error) throw new Error(r2.error.message);
            return r2.data || [];
          });
        }
        throw new Error(res.error.message);
      }
      return res.data || [];
    });
  }

  // --- Render a single table card ---

  function renderCard(card) {
    var entitySchema = schema[card.entity];
    if (!entitySchema) {
      var stubEl = el('div', { class: 'dn-card', 'data-card-id': card.id });
      stubEl.appendChild(el('div', { class: 'dn-card-header' }, [
        el('div', { class: 'dn-card-title', text: card.entity }),
        el('div', { class: 'dn-card-meta', text: '(no schema descriptor)' })
      ]));
      stubEl.appendChild(el('div', { class: 'dn-empty', text: 'No schema descriptor for this table.' }));
      return stubEl;
    }

    var result = getRowsForCard(card);
    var cardEl = el('div', { class: 'dn-card', 'data-card-id': card.id });

    // Header
    var headerLeft = el('div', { class: 'dn-card-title', text: card.entity });
    var meta = el('div', { class: 'dn-card-meta' });
    var metaText;
    if (result.state === 'ready') {
      var n = result.rows.length;
      metaText = '(' + n + ' row' + (n === 1 ? '' : 's') + ')';
    } else if (result.state === 'loading') {
      metaText = '(loading…)';
    } else {
      metaText = '(error)';
    }
    meta.appendChild(document.createTextNode(metaText));
    if (card.filter) {
      meta.appendChild(el('span', {
        class: 'dn-card-filter',
        text: 'filtered: ' + card.filter.column + '=' + shortenId(card.filter.value)
      }));
    }
    // Close button on every card except the first
    var closeBtn = el('button', {
      class: 'dn-card-close',
      type: 'button',
      title: 'Close card',
      'aria-label': 'Close card',
      'data-action': 'card-close',
      'data-card-id': card.id,
      text: '×'
    });
    var headerRight = el('div', { class: 'dn-card-header-right' }, [meta, closeBtn]);
    cardEl.appendChild(el('div', { class: 'dn-card-header' }, [headerLeft, headerRight]));

    // Body — switch on state
    if (result.state === 'loading') {
      cardEl.appendChild(el('div', { class: 'dn-loading', text: 'Loading…' }));
      return cardEl;
    }
    if (result.state === 'error') {
      cardEl.appendChild(el('div', { class: 'dn-error' }, [
        el('strong', { text: 'Fetch error: ' }),
        document.createTextNode(result.message || 'unknown error')
      ]));
      return cardEl;
    }

    var rows = result.rows;
    if (!rows || rows.length === 0) {
      cardEl.appendChild(el('div', { class: 'dn-empty', text: 'No rows yet — this table is in the schema but not yet populated.' }));
      return cardEl;
    }

    // Table — minimal columns + session adds
    var table = el('table', { class: 'dn-table' });
    var gridCols = gridColumnsFor(card.entity);

    // Header row
    var thead = el('thead');
    var headRow = el('tr');
    var widthsForEntity = sessionColumnWidths[card.entity] || {};
    gridCols.forEach(function (col, colIdx) {
      var th;
      if (isSessionColumn(card.entity, col)) {
        th = el('th', {
          class: 'dn-th-session',
          'data-col': col,
          'data-col-idx': String(colIdx),
          'data-entity': card.entity,
          title: 'Session-added · right-click to remove · double-click right edge to auto-fit'
        });
        th.appendChild(document.createTextNode(col));
        var rmBtn = el('span', {
          class: 'dn-th-remove',
          'data-action': 'col-remove',
          'data-col': col,
          'data-entity': card.entity,
          title: 'Remove from this session',
          text: '×'
        });
        th.appendChild(rmBtn);
      } else {
        th = el('th', {
          text: columnLabel(col),
          'data-col': col,
          'data-col-idx': String(colIdx),
          'data-entity': card.entity,
          title: 'Double-click right edge to auto-fit column'
        });
      }
      // Resize handle on every header — double-click auto-fits the column
      var handle = el('span', {
        class: 'dn-th-resize',
        'data-action': 'col-autofit',
        'data-col': col,
        'data-col-idx': String(colIdx),
        'data-entity': card.entity,
        title: 'Double-click to auto-fit'
      });
      th.appendChild(handle);
      // Apply any session-stored width
      if (widthsForEntity[col] != null) {
        th.style.width = widthsForEntity[col] + 'px';
        th.style.maxWidth = widthsForEntity[col] + 'px';
        th.style.minWidth = widthsForEntity[col] + 'px';
      }
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    var tbody = el('tbody');
    rows.forEach(function (row) {
      var rowId = row[entitySchema.pk];
      var tr = el('tr', {
        'data-row-id': rowId == null ? '' : String(rowId),
        'data-action': 'row-inspect'
      });
      if (card.activeRowId === rowId) tr.classList.add('dn-row-active');
      if (inspectorSelection &&
          inspectorSelection.cardId === card.id &&
          String(inspectorSelection.rowId) === String(rowId)) {
        tr.classList.add('dn-row-inspected');
      }

      gridCols.forEach(function (col) {
        var td = renderCell(card, row, col, entitySchema);
        if (widthsForEntity[col] != null) {
          td.style.width = widthsForEntity[col] + 'px';
          td.style.maxWidth = widthsForEntity[col] + 'px';
          td.style.minWidth = widthsForEntity[col] + 'px';
        }
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    cardEl.appendChild(table);

    return cardEl;
  }

  function renderCell(card, row, col, entitySchema) {
    // Title key — synthetic cell rendering the titleTemplate
    if (col === TITLE_KEY) {
      var titleText = renderTitle(card.entity, row);
      var titleTd = el('td');
      var titleEl = el('div', {
        class: 'dn-cell-title',
        title: titleText,
        text: titleText
      });
      titleTd.appendChild(titleEl);
      return titleTd;
    }

    // Foreign-key column?
    var fk = (entitySchema.foreignKeys || []).find(function (f) { return f.column === col; });
    if (fk) {
      var val = row[col];
      var td = el('td');
      if (val == null || val === '') {
        td.appendChild(el('span', { class: 'dn-cell-null', text: '—' }));
        return td;
      }
      var link = el('a', {
        class: 'dn-cell-fk',
        href: '#',
        'data-action': 'fk-back',
        'data-target-entity': fk.references.split('.')[0],
        'data-target-column': fk.references.split('.')[1],
        'data-target-value': val,
        'data-source-card-id': card.id,
        'data-source-row-id': row[entitySchema.pk] == null ? '' : String(row[entitySchema.pk]),
        text: shortenId(val)
      });
      link.title = val;
      td.appendChild(link);
      return td;
    }

    // Reverse-relationship column?
    var rr = (entitySchema.reverseRelationships || []).find(function (r) { return r.name === col; });
    if (rr) {
      var parts = rr.via.split('.');
      var childEntity = parts[0];
      var childFkColumn = parts[1];
      var pkVal = row[entitySchema.pk];
      var td = el('td');
      // We don't know the child row count without a separate fetch.
      // Render an "open →" affordance that fetches on click.
      var link = el('a', {
        class: 'dn-cell-rev',
        href: '#',
        'data-action': 'rev-open',
        'data-target-entity': childEntity,
        'data-target-column': childFkColumn,
        'data-target-value': pkVal == null ? '' : String(pkVal),
        'data-source-card-id': card.id,
        'data-source-row-id': pkVal == null ? '' : String(pkVal),
        'data-source-column': col,
        text: 'open'
      });
      link.appendChild(el('span', { class: 'dn-rev-arrow', text: ' →' }));
      td.appendChild(link);
      return td;
    }

    // JSONB column?
    if ((entitySchema.jsonbColumns || []).indexOf(col) !== -1) {
      return renderJsonbCell(row, col, card, row[entitySchema.pk]);
    }

    // Primary-key column with long IDs — render compactly
    if (col === entitySchema.pk && typeof row[col] === 'string' && row[col].length > 20) {
      var tdpk = el('td');
      var span = el('span', { class: 'dn-cell-id', text: row[col] });
      span.title = row[col];
      tdpk.appendChild(span);
      return tdpk;
    }

    // Array (Postgres text[]) → render as comma-joined truncated list
    if (Array.isArray(row[col])) {
      var arrTd = el('td');
      var arrText = row[col].map(String).join(', ');
      var div = el('div', { class: 'dn-cell-trunc', text: arrText });
      div.title = arrText;
      arrTd.appendChild(div);
      return arrTd;
    }

    var rawVal = row[col];
    if (rawVal == null) return el('td', { text: '' });

    // timestamps — show short ISO
    if (rawVal && typeof rawVal === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(rawVal)) {
      var tsTd = el('td');
      var short = rawVal.slice(0, 10);
      var span2 = el('span', { class: 'dn-cell-ts', text: short });
      span2.title = rawVal;
      tsTd.appendChild(span2);
      return tsTd;
    }

    if (typeof rawVal === 'string' && rawVal.length > 60) {
      var truncTd = el('td');
      var truncDiv = el('div', { class: 'dn-cell-trunc', text: rawVal });
      truncDiv.title = rawVal;
      truncTd.appendChild(truncDiv);
      return truncTd;
    }

    return el('td', { text: String(rawVal) });
  }

  function renderJsonbCell(row, col, card, rowPk) {
    var obj = row[col];
    var td = el('td');
    if (obj == null) {
      td.appendChild(el('span', { class: 'dn-cell-null', text: '—' }));
      return td;
    }
    // If it's a primitive (rare) just render as string
    if (typeof obj !== 'object') {
      var primDiv = el('div', { class: 'dn-cell-trunc', text: String(obj) });
      primDiv.title = String(obj);
      td.appendChild(primDiv);
      return td;
    }

    var keys = Object.keys(obj);
    var container = el('div', { class: 'dn-jsonb', 'data-jsonb-key': col, 'data-row-pk': rowPk == null ? '' : String(rowPk) });

    // Build summary
    var summaryBits = [keys.length + ' key' + (keys.length === 1 ? '' : 's')];
    var taken = 0;
    JSONB_SUMMARY_PRIORITY.forEach(function (k) {
      if (taken >= 3) return;
      if (Array.isArray(obj[k]) && obj[k].length) {
        summaryBits.push(String(obj[k][0]));
        taken++;
      }
    });
    if (taken < 3) {
      keys.forEach(function (k) {
        if (taken >= 3) return;
        if (JSONB_SUMMARY_PRIORITY.indexOf(k) !== -1) return;
        var v = obj[k];
        if (Array.isArray(v) && v.length) {
          summaryBits.push(String(v[0]));
          taken++;
        } else if (v && typeof v !== 'object') {
          summaryBits.push(String(v).slice(0, 20));
          taken++;
        }
      });
    }

    var summary = el('span', { class: 'dn-jsonb-summary', text: summaryBits.join(' · ') });
    var toggle = el('span', { class: 'dn-jsonb-toggle', text: '[▼]', 'data-action': 'jsonb-toggle' });
    container.appendChild(summary);
    container.appendChild(toggle);

    // Pre-build expanded view (hidden initially)
    var expanded = el('div', { class: 'dn-jsonb-expanded' });
    keys.forEach(function (k) {
      expanded.appendChild(el('div', { class: 'dn-jsonb-key', text: k }));
      var vals = el('div', { class: 'dn-jsonb-vals' });
      var v = obj[k];
      var arr = Array.isArray(v) ? v : [v];
      arr.forEach(function (vi) {
        var pillText;
        if (vi == null) pillText = 'null';
        else if (typeof vi === 'object') pillText = JSON.stringify(vi);
        else pillText = String(vi);
        vals.appendChild(el('span', { class: 'dn-jsonb-pill', text: pillText }));
      });
      expanded.appendChild(vals);
    });
    expanded.style.display = 'none';
    container.appendChild(expanded);

    td.appendChild(container);
    return td;
  }

  // --- Open a new card to the right (or activate existing) ---

  function openOrActivate(opts) {
    // opts: { entity, filter: {column,value}|null, sourceCardId, sourceRowId, sourceColumn, relationKind }
    // Try to find an existing card with same entity + same filter
    var existing = openCards.find(function (c) {
      if (c.entity !== opts.entity) return false;
      if (!c.filter && !opts.filter) return true;
      if (!c.filter || !opts.filter) return false;
      return c.filter.column === opts.filter.column && String(c.filter.value) === String(opts.filter.value);
    });

    if (existing) {
      existing.sourceCardId = opts.sourceCardId;
      existing.sourceRowId = opts.sourceRowId;
      existing.sourceColumn = opts.sourceColumn;
      existing.relationKind = opts.relationKind;
      if (opts.sourceCardId) {
        var srcCard = openCards.find(function (c) { return c.id === opts.sourceCardId; });
        if (srcCard) srcCard.activeRowId = opts.sourceRowId;
      }
      renderAll();
      scrollCardIntoView(existing.id);
      return existing;
    }

    cardCounter++;
    var card = {
      id: 'card-' + cardCounter,
      entity: opts.entity,
      filter: opts.filter || null,
      sourceCardId: opts.sourceCardId || null,
      sourceRowId: opts.sourceRowId || null,
      sourceColumn: opts.sourceColumn || null,
      relationKind: opts.relationKind || null,
      activeRowId: null
    };
    if (opts.sourceCardId) {
      var srcCard2 = openCards.find(function (c) { return c.id === opts.sourceCardId; });
      if (srcCard2) srcCard2.activeRowId = opts.sourceRowId;
    }
    openCards.push(card);
    renderAll();
    scrollCardIntoView(card.id);
    return card;
  }

  function scrollCardIntoView(cardId) {
    setTimeout(function () {
      var wrap = document.querySelector('.dn-canvas-wrap');
      var card = document.querySelector('.dn-card[data-card-id="' + cardId + '"]');
      if (!wrap || !card) return;
      var cardRect = card.getBoundingClientRect();
      var wrapRect = wrap.getBoundingClientRect();
      var target = wrap.scrollLeft + cardRect.right - wrapRect.right + 32;
      if (cardRect.right > wrapRect.right) {
        wrap.scrollTo({ left: target, behavior: 'smooth' });
      }
    }, 30);
  }

  // --- Render the whole canvas ---

  function renderAll() {
    var cards = document.getElementById('dn-cards');
    var canvas = document.getElementById('dn-canvas');
    if (!cards || !canvas) return;
    cards.innerHTML = '';
    openCards.forEach(function (c) {
      cards.appendChild(renderCard(c));
    });
    requestAnimationFrame(function () {
      var totalWidth = cards.scrollWidth + 36;
      canvas.style.minWidth = totalWidth + 'px';
      scheduleRedraw();
      renderMinimap();
    });
  }

  // --- Draw SVG relationship lines ---

  function scheduleRedraw() {
    if (redrawScheduled) return;
    redrawScheduled = true;
    requestAnimationFrame(function () {
      redrawScheduled = false;
      drawLines();
      renderMinimap();
    });
  }

  function drawLines() {
    var svg = document.getElementById('dn-overlay');
    var canvas = document.getElementById('dn-canvas');
    if (!svg || !canvas) return;
    svg.setAttribute('width', canvas.scrollWidth);
    svg.setAttribute('height', canvas.scrollHeight);
    svg.style.width = canvas.scrollWidth + 'px';
    svg.style.height = canvas.scrollHeight + 'px';
    svg.innerHTML = '';

    openCards.forEach(function (card) {
      if (!card.sourceCardId) return;
      var srcCardEl = canvas.querySelector('.dn-card[data-card-id="' + card.sourceCardId + '"]');
      var tgtCardEl = canvas.querySelector('.dn-card[data-card-id="' + card.id + '"]');
      if (!srcCardEl || !tgtCardEl) return;

      var srcRow = card.sourceRowId == null
        ? null
        : srcCardEl.querySelector('tr[data-row-id="' + cssEscape(String(card.sourceRowId)) + '"]');
      if (!srcRow) return;

      var srcCardObj = openCards.find(function (c) { return c.id === card.sourceCardId; });
      if (!srcCardObj) return;
      var srcSchema = schema[srcCardObj.entity];
      if (!srcSchema) return;
      // Use the rendered grid columns (post-minimal-grid). If the source column
      // is no longer visible (e.g., methodology_version FK is hidden), anchor
      // the line to the title cell instead.
      var gridCols = gridColumnsFor(srcCardObj.entity);
      var colIdx = gridCols.indexOf(card.sourceColumn);
      if (colIdx < 0) colIdx = 0; // title cell
      var srcCell = srcRow.children[colIdx];
      if (!srcCell) return;

      var srcRect = srcCell.getBoundingClientRect();
      var canvasRectNow = canvas.getBoundingClientRect();
      var sx = (srcRect.right - canvasRectNow.left) + canvas.scrollLeft;
      var sy = (srcRect.top + srcRect.height / 2 - canvasRectNow.top) + canvas.scrollTop;

      var tgtRows = tgtCardEl.querySelectorAll('tbody tr');
      var stroke = card.relationKind === 'reverse' ? COLOUR_REV : COLOUR_FK;
      var dash = card.relationKind === 'reverse' ? '5,3' : '0';

      tgtRows.forEach(function (tr, i) {
        var tRect = tr.getBoundingClientRect();
        var tx = (tRect.left - canvasRectNow.left) + canvas.scrollLeft;
        var ty = (tRect.top + tRect.height / 2 - canvasRectNow.top) + canvas.scrollTop;

        var fan = (i - (tgtRows.length - 1) / 2) * 6;
        var c1x = sx + 24;
        var c1y = sy + fan;
        var c2x = tx - 24;
        var c2y = ty - fan;
        var d = 'M ' + sx + ' ' + sy +
                ' C ' + c1x + ' ' + c1y +
                ', ' + c2x + ' ' + c2y +
                ', ' + tx + ' ' + ty;
        var path = svgEl('path', {
          d: d,
          stroke: stroke,
          'stroke-width': '1.5',
          fill: 'none',
          'stroke-dasharray': dash
        });
        svg.appendChild(path);

        svg.appendChild(svgEl('circle', { cx: tx, cy: ty, r: '3', fill: stroke }));
        svg.appendChild(svgEl('circle', { cx: sx, cy: sy, r: '2.5', fill: stroke }));
      });
    });
  }

  function cssEscape(s) {
    if (window.CSS && CSS.escape) return CSS.escape(s);
    return String(s).replace(/[^a-zA-Z0-9_-]/g, '\\$&');
  }

  // --- Minimap ---

  function renderMinimap() {
    var mm = document.getElementById('dn-minimap-inner');
    var vp = document.getElementById('dn-minimap-viewport');
    var canvas = document.getElementById('dn-canvas');
    var wrap = document.querySelector('.dn-canvas-wrap');
    var mmHost = document.getElementById('dn-minimap');
    if (!mm || !vp || !canvas || !wrap || !mmHost) return;

    var canvasWidth = canvas.scrollWidth || 1;
    var mmWidth = mmHost.clientWidth || 1;
    var scale = mmWidth / canvasWidth;

    mm.innerHTML = '';

    var cardEls = canvas.querySelectorAll('.dn-card');
    var positions = [];
    cardEls.forEach(function (cEl) {
      var rect = cEl.getBoundingClientRect();
      var canvasRect = canvas.getBoundingClientRect();
      var leftInCanvas = (rect.left - canvasRect.left) + canvas.scrollLeft;
      var widthInCanvas = rect.width;
      var mmLeft = leftInCanvas * scale;
      var mmW = Math.max(20, widthInCanvas * scale);
      var titleEl = cEl.querySelector('.dn-card-title');
      var box = el('div', {
        class: 'dn-mm-card',
        'data-card-id': cEl.getAttribute('data-card-id'),
        text: titleEl ? titleEl.textContent : ''
      });
      box.style.left = mmLeft + 'px';
      box.style.width = mmW + 'px';
      mm.appendChild(box);
      positions.push({
        id: cEl.getAttribute('data-card-id'),
        left: mmLeft,
        width: mmW,
        centre: mmLeft + mmW / 2
      });
    });

    for (var i = 1; i < positions.length; i++) {
      var prev = positions[i - 1];
      var cur = positions[i];
      var edge = el('div', { class: 'dn-mm-edge' });
      edge.style.left = (prev.left + prev.width) + 'px';
      edge.style.width = (cur.left - (prev.left + prev.width)) + 'px';
      mm.appendChild(edge);
    }

    var viewportLeft = wrap.scrollLeft * scale;
    var viewportW = (wrap.clientWidth * scale);
    vp.style.left = viewportLeft + 'px';
    vp.style.width = Math.min(mmWidth, viewportW) + 'px';
  }

  // --- Event wiring ---

  function onCanvasClick(e) {
    var target = e.target;

    // Session-column remove button on header
    var colRemove = target.closest('[data-action="col-remove"]');
    if (colRemove) {
      e.preventDefault();
      e.stopPropagation();
      var rmEntity = colRemove.getAttribute('data-entity');
      var rmCol = colRemove.getAttribute('data-col');
      removeSessionColumn(rmEntity, rmCol);
      return;
    }

    // JSONB toggle
    var jsonbToggle = target.closest('[data-action="jsonb-toggle"]');
    if (jsonbToggle) {
      e.preventDefault();
      var container = jsonbToggle.closest('.dn-jsonb');
      var expanded = container.querySelector('.dn-jsonb-expanded');
      var summary = container.querySelector('.dn-jsonb-summary');
      if (expanded.style.display === 'none') {
        expanded.style.display = 'grid';
        summary.style.display = 'none';
        jsonbToggle.textContent = '[▲]';
      } else {
        expanded.style.display = 'none';
        summary.style.display = 'inline';
        jsonbToggle.textContent = '[▼]';
      }
      scheduleRedraw();
      return;
    }

    // Card close
    var closeBtn = target.closest('[data-action="card-close"]');
    if (closeBtn) {
      e.preventDefault();
      var cardId = closeBtn.getAttribute('data-card-id');
      // Don't close the only card
      if (openCards.length <= 1) return;
      openCards = openCards.filter(function (c) { return c.id !== cardId; });
      // Any cards whose source was this card lose their line (clear the source)
      openCards.forEach(function (c) {
        if (c.sourceCardId === cardId) {
          c.sourceCardId = null;
          c.sourceRowId = null;
          c.sourceColumn = null;
          c.relationKind = null;
        }
      });
      renderAll();
      return;
    }

    // Reverse-relationship open
    var revLink = target.closest('[data-action="rev-open"]');
    if (revLink) {
      e.preventDefault();
      openOrActivate({
        entity: revLink.getAttribute('data-target-entity'),
        filter: {
          column: revLink.getAttribute('data-target-column'),
          value: revLink.getAttribute('data-target-value')
        },
        sourceCardId: revLink.getAttribute('data-source-card-id'),
        sourceRowId: revLink.getAttribute('data-source-row-id'),
        sourceColumn: revLink.getAttribute('data-source-column'),
        relationKind: 'reverse'
      });
      return;
    }

    // Forward FK click: highlight the parent row in the existing parent card;
    // if no such card open, open it (filtered to the single parent row).
    var fkLink = target.closest('[data-action="fk-back"]');
    if (fkLink) {
      e.preventDefault();
      var targetEntity = fkLink.getAttribute('data-target-entity');
      var targetColumn = fkLink.getAttribute('data-target-column');
      var targetValue = fkLink.getAttribute('data-target-value');
      var parent = openCards.find(function (c) { return c.entity === targetEntity && !c.filter; }) ||
                   openCards.find(function (c) { return c.entity === targetEntity; });
      if (parent) {
        flashRow(parent.id, targetValue);
      } else {
        openOrActivate({
          entity: targetEntity,
          filter: { column: targetColumn, value: targetValue },
          sourceCardId: fkLink.getAttribute('data-source-card-id'),
          sourceRowId: fkLink.getAttribute('data-source-row-id'),
          sourceColumn: fkLink.getAttribute('data-target-column'),
          relationKind: 'forward'
        });
        setTimeout(function () {
          var newParent = openCards.find(function (c) { return c.entity === targetEntity; });
          if (newParent) flashRow(newParent.id, targetValue);
        }, 200);
      }
      return;
    }

    // Minimap card click → scroll main canvas to that card
    var mmCard = target.closest('.dn-mm-card');
    if (mmCard) {
      var mmCardId = mmCard.getAttribute('data-card-id');
      var mmCardEl = document.querySelector('.dn-card[data-card-id="' + mmCardId + '"]');
      var wrap = document.querySelector('.dn-canvas-wrap');
      var canvas = document.getElementById('dn-canvas');
      if (mmCardEl && wrap && canvas) {
        var rect = mmCardEl.getBoundingClientRect();
        var canvasRect = canvas.getBoundingClientRect();
        var leftInCanvas = (rect.left - canvasRect.left) + canvas.scrollLeft;
        wrap.scrollTo({ left: Math.max(0, leftInCanvas - 24), behavior: 'smooth' });
      }
      return;
    }

    // Inspector close button
    if (target.closest('#dn-inspector-close')) {
      e.preventDefault();
      setInspectorVisible(false);
      return;
    }

    // Inspector reopen button
    if (target.closest('#dn-inspector-reopen')) {
      e.preventDefault();
      setInspectorVisible(true);
      return;
    }

    // Inspector tree toggle
    var treeToggle = target.closest('[data-action="tree-toggle"]');
    if (treeToggle) {
      e.preventDefault();
      var node = treeToggle.parentElement.querySelector('.dn-insp-tree-node');
      if (!node) return;
      if (node.style.display === 'none') {
        node.style.display = 'block';
        treeToggle.textContent = '▼';
      } else {
        node.style.display = 'none';
        treeToggle.textContent = '▶';
      }
      return;
    }

    // Inspector promote button (+)
    var promote = target.closest('[data-action="promote-col"]');
    if (promote) {
      e.preventDefault();
      e.stopPropagation();
      addSessionColumn(promote.getAttribute('data-entity'),
                       promote.getAttribute('data-col'));
      return;
    }

    // Row click → populate Inspector (skip if click was inside a nav cell or jsonb cell)
    var clickedRow = target.closest('tr[data-action="row-inspect"]');
    if (clickedRow) {
      // Ignore if the click landed on an interactive nav element (already handled above by return)
      // or on a JSONB toggle (which returned earlier). We're past those, so it's a safe row click.
      var cardEl = clickedRow.closest('.dn-card');
      if (!cardEl) return;
      var clickedCardId = cardEl.getAttribute('data-card-id');
      var clickedRowId = clickedRow.getAttribute('data-row-id');
      inspectRow(clickedCardId, clickedRowId);
      return;
    }
  }

  // Double-click handler:
  //  - resize handle on a column header → auto-fit that column
  //  - Inspector field row → promote that attribute to a grid column
  function onCanvasDblClick(e) {
    var handle = e.target.closest('[data-action="col-autofit"]');
    if (handle) {
      e.preventDefault();
      e.stopPropagation();
      autoFitColumn(
        handle.getAttribute('data-entity'),
        handle.getAttribute('data-col'),
        parseInt(handle.getAttribute('data-col-idx'), 10)
      );
      return;
    }

    var inspRow = e.target.closest('.dn-insp-row');
    if (!inspRow) return;
    var col = inspRow.getAttribute('data-col');
    var entity = inspRow.getAttribute('data-entity');
    if (!col || !entity) return;
    e.preventDefault();
    addSessionColumn(entity, col);
  }

  // ---- Card-title hover tooltip (entity description popup) ----

  var tableTooltipEl = null;
  function ensureTableTooltip() {
    if (tableTooltipEl) return tableTooltipEl;
    tableTooltipEl = document.createElement('div');
    tableTooltipEl.className = 'dn-table-tooltip';
    tableTooltipEl.style.display = 'none';
    document.body.appendChild(tableTooltipEl);
    return tableTooltipEl;
  }
  function onCardTitleHover(e) {
    var t = e.target.closest('.dn-card-title');
    if (!t) return;
    var entity = (t.textContent || '').trim();
    var def = (window.ENTITY_DESCRIPTIONS || {})[entity];
    if (!def) return;
    var tt = ensureTableTooltip();
    tt.innerHTML = '';
    var name = document.createElement('div');
    name.className = 'dn-tt-name';
    name.textContent = entity;
    tt.appendChild(name);
    var metaText = [def.layer, def.status].filter(Boolean).join(' · ');
    if (metaText) {
      var meta = document.createElement('div');
      meta.className = 'dn-tt-meta';
      meta.textContent = metaText;
      tt.appendChild(meta);
    }
    if (def.source) {
      var src = document.createElement('div');
      src.className = 'dn-tt-source';
      src.textContent = def.source;
      tt.appendChild(src);
    }
    if (def.description) {
      var desc = document.createElement('div');
      desc.className = 'dn-tt-desc';
      desc.textContent = def.description;
      tt.appendChild(desc);
    }
    if (def.role) {
      var role = document.createElement('div');
      role.className = 'dn-tt-role';
      var strong = document.createElement('strong');
      strong.textContent = 'Role: ';
      role.appendChild(strong);
      role.appendChild(document.createTextNode(def.role));
      tt.appendChild(role);
    }
    var rect = t.getBoundingClientRect();
    tt.style.display = 'block';
    tt.style.position = 'fixed';
    tt.style.left = Math.round(rect.left) + 'px';
    tt.style.top = Math.round(rect.bottom + 6) + 'px';
    var ttRect = tt.getBoundingClientRect();
    if (ttRect.right > window.innerWidth - 8) {
      tt.style.left = Math.max(8, Math.round(window.innerWidth - ttRect.width - 8)) + 'px';
    }
  }
  function onCardTitleLeave(e) {
    if (e.target.closest('.dn-card-title') && tableTooltipEl) {
      tableTooltipEl.style.display = 'none';
    }
  }

  // Measure the natural rendered width of a DOM element by cloning it
  // off-screen with no width constraints, then read scrollWidth.
  function measureNaturalWidth(srcEl) {
    if (!srcEl) return 0;
    var clone = srcEl.cloneNode(true);
    clone.style.position = 'absolute';
    clone.style.visibility = 'hidden';
    clone.style.left = '-9999px';
    clone.style.top = '0';
    clone.style.width = 'auto';
    clone.style.maxWidth = 'none';
    clone.style.minWidth = '0';
    clone.style.whiteSpace = 'nowrap';
    clone.style.overflow = 'visible';
    // Strip the resize-handle span so it doesn't pad the measurement
    var handles = clone.querySelectorAll('.dn-th-resize');
    for (var h = 0; h < handles.length; h++) {
      handles[h].parentNode && handles[h].parentNode.removeChild(handles[h]);
    }
    // Unwrap inner truncators so we measure the FULL natural content
    var truncs = clone.querySelectorAll('.dn-cell-trunc, .dn-cell-title');
    for (var i = 0; i < truncs.length; i++) {
      truncs[i].style.maxWidth = 'none';
      truncs[i].style.overflow = 'visible';
      truncs[i].style.textOverflow = 'clip';
      truncs[i].style.whiteSpace = 'nowrap';
    }
    document.body.appendChild(clone);
    var w = clone.scrollWidth;
    document.body.removeChild(clone);
    return w;
  }

  // Auto-fit a column on a given entity: measure every td and the th
  // for this column index across every open card of this entity (so a
  // single auto-fit handles all visible instances consistently), pick
  // the widest, cap at AUTOFIT_MAX_PX, persist, re-render.
  function autoFitColumn(entity, col, colIdx) {
    if (!entity || !col || isNaN(colIdx)) return;
    var widest = AUTOFIT_MIN_PX;
    // Walk every open card with this entity, sample header + body cells in the matching colIdx
    var cards = document.querySelectorAll('.dn-card');
    cards.forEach(function (cardEl) {
      // Filter to cards whose internal gridCols line up — best signal is the th data-entity
      var th = cardEl.querySelector('thead th[data-entity="' + cssEscape(entity) + '"][data-col-idx="' + colIdx + '"]');
      if (!th) return;
      // Header text + handle space
      var headerNatural = measureNaturalWidth(th) + 8;
      if (headerNatural > widest) widest = headerNatural;
      var bodyCells = cardEl.querySelectorAll('tbody tr');
      bodyCells.forEach(function (tr) {
        var cell = tr.children[colIdx];
        if (!cell) return;
        var w = measureNaturalWidth(cell) + 16; // padding + breathing room
        if (w > widest) widest = w;
      });
    });
    widest = Math.min(widest, AUTOFIT_MAX_PX);
    widest = Math.max(widest, AUTOFIT_MIN_PX);

    if (!sessionColumnWidths[entity]) sessionColumnWidths[entity] = {};
    sessionColumnWidths[entity][col] = Math.round(widest);
    renderAll();
  }

  // Right-click on session column header → simple confirm-style menu
  function onCanvasContextMenu(e) {
    var sessTh = e.target.closest('.dn-th-session');
    if (!sessTh) return;
    e.preventDefault();
    closeContextMenu();
    var entity = sessTh.getAttribute('data-entity');
    var col = sessTh.getAttribute('data-col');
    var menu = el('div', { class: 'dn-ctx-menu', id: 'dn-ctx-menu' });
    var item = el('div', {
      class: 'dn-ctx-item',
      text: 'Remove "' + col + '" from this session'
    });
    item.addEventListener('click', function () {
      closeContextMenu();
      removeSessionColumn(entity, col);
    });
    menu.appendChild(item);
    document.body.appendChild(menu);
    var x = Math.min(e.clientX, window.innerWidth - 200);
    var y = Math.min(e.clientY, window.innerHeight - 40);
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';
    setTimeout(function () {
      document.addEventListener('click', closeContextMenuOnce, { once: true });
    }, 0);
  }

  function closeContextMenu() {
    var existing = document.getElementById('dn-ctx-menu');
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
  }

  function closeContextMenuOnce() {
    closeContextMenu();
  }

  function flashRow(cardId, rowId) {
    var cardEl = document.querySelector('.dn-card[data-card-id="' + cardId + '"]');
    var wrap = document.querySelector('.dn-canvas-wrap');
    var canvas = document.getElementById('dn-canvas');
    if (!cardEl || !wrap || !canvas) return;
    var rect = cardEl.getBoundingClientRect();
    var canvasRect = canvas.getBoundingClientRect();
    var leftInCanvas = (rect.left - canvasRect.left) + canvas.scrollLeft;
    wrap.scrollTo({ left: Math.max(0, leftInCanvas - 24), behavior: 'smooth' });

    var row = cardEl.querySelector('tr[data-row-id="' + cssEscape(String(rowId)) + '"]');
    if (!row) return;
    row.classList.add('dn-row-flash');
    setTimeout(function () { row.classList.remove('dn-row-flash'); }, 700);
  }

  // --- Object Inspector ---

  function setInspectorVisible(v) {
    inspectorVisible = !!v;
    var ws = document.getElementById('dn-workspace');
    var reopen = document.getElementById('dn-inspector-reopen');
    if (ws) ws.classList.toggle('inspector-hidden', !inspectorVisible);
    if (reopen) {
      if (inspectorVisible) reopen.setAttribute('hidden', '');
      else reopen.removeAttribute('hidden');
    }
    scheduleRedraw();
  }

  // Public: click a row → populate Inspector with that record
  function inspectRow(cardId, rowId) {
    var card = openCards.find(function (c) { return c.id === cardId; });
    if (!card) return;
    var entry = dataCache[cacheKey(card.entity, card.filter)];
    if (!entry || entry.state !== 'ready') return;
    var entitySchema = schema[card.entity];
    if (!entitySchema) return;
    var row = entry.rows.find(function (r) {
      return String(r[entitySchema.pk]) === String(rowId);
    });
    if (!row) return;
    inspectorSelection = {
      entity: card.entity,
      row: row,
      cardId: cardId,
      rowId: rowId
    };
    // If Inspector hidden, surface it on first click? Spec says default visible,
    // and the hide button is opt-in. Honour user's hidden choice — don't force open.
    renderInspector();
    // Update selected-row highlight on the grid
    renderAll();
  }

  function renderInspector() {
    var body = document.getElementById('dn-inspector-body');
    if (!body) return;
    body.innerHTML = '';

    if (!inspectorSelection) {
      body.appendChild(el('div', {
        class: 'dn-inspector-empty',
        text: 'Click a record in any table to inspect.'
      }));
      return;
    }

    var sel = inspectorSelection;
    var entitySchema = schema[sel.entity];
    inspectorRenderId++;
    var myRenderId = inspectorRenderId;

    // Header: entity + identity (title)
    body.appendChild(el('div', { class: 'dn-insp-entity', text: sel.entity }));
    body.appendChild(el('div', {
      class: 'dn-insp-identity',
      text: renderTitle(sel.entity, sel.row)
    }));

    // ---- Relationships section (new in v0.3) -----------------------
    renderInspectorRelationships(body, sel, entitySchema, myRenderId);

    // ---- Fields section --------------------------------------------
    body.appendChild(el('div', { class: 'dn-insp-section-title', text: 'Fields' }));

    // All fields, in row-property order (Object.keys preserves insertion = column order from PG)
    var fieldList = el('div', { class: 'dn-insp-fields' });
    var keys = Object.keys(sel.row);
    var sessAdds = sessionGridColumns[sel.entity] || [];
    keys.forEach(function (k) {
      var v = sel.row[k];
      var fkDescr = (entitySchema.foreignKeys || []).find(function (f) { return f.column === k; });
      var isJsonb = (entitySchema.jsonbColumns || []).indexOf(k) !== -1 ||
                    (v && typeof v === 'object' && !Array.isArray(v));
      var isOnGrid = sessAdds.indexOf(k) !== -1;

      var rowDiv = el('div', {
        class: 'dn-insp-row' + (isOnGrid ? ' is-on-grid' : ''),
        'data-col': k,
        'data-entity': sel.entity
      });

      rowDiv.appendChild(el('div', { class: 'dn-insp-key', text: k }));

      var valDiv = el('div', { class: 'dn-insp-val' });
      if (v == null) {
        valDiv.appendChild(el('span', { class: 'dn-insp-null', text: 'null' }));
      } else if (fkDescr) {
        var fkLink = el('a', {
          class: 'dn-cell-fk',
          href: '#',
          'data-action': 'fk-back',
          'data-target-entity': fkDescr.references.split('.')[0],
          'data-target-column': fkDescr.references.split('.')[1],
          'data-target-value': v,
          'data-source-card-id': sel.cardId,
          'data-source-row-id': sel.rowId,
          text: String(v)
        });
        fkLink.title = String(v);
        valDiv.appendChild(fkLink);
      } else if (isJsonb && typeof v === 'object') {
        valDiv.appendChild(renderTree(v, 0));
      } else if (Array.isArray(v)) {
        valDiv.appendChild(renderTree(v, 0));
      } else if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(v)) {
        valDiv.appendChild(document.createTextNode(v));
      } else {
        valDiv.appendChild(document.createTextNode(String(v)));
      }
      rowDiv.appendChild(valDiv);

      // Promote (+) button — every field is promotable now (title is the only structural cell)
      var structural = false;
      if (!structural) {
        var plus = el('button', {
          class: 'dn-insp-promote',
          type: 'button',
          'data-action': 'promote-col',
          'data-col': k,
          'data-entity': sel.entity,
          title: isOnGrid ? 'Already on grid — click to remove' : 'Add as grid column for this session',
          text: isOnGrid ? '✓' : '+'
        });
        if (isOnGrid) {
          plus.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            removeSessionColumn(sel.entity, k);
          });
        }
        rowDiv.appendChild(plus);
      } else {
        rowDiv.appendChild(el('span', { class: 'dn-insp-promote', text: '' }));
      }

      fieldList.appendChild(rowDiv);
    });
    body.appendChild(fieldList);
  }

  // Render the "Relationships" section at the top of the Inspector.
  // Shows ↑ Forward (parents) — clickable FK links —
  // and ↓ Reverse (children) — clickable opener with lazy row counts.
  function renderInspectorRelationships(body, sel, entitySchema, myRenderId) {
    var fks = (entitySchema && entitySchema.foreignKeys) || [];
    var rrs = (entitySchema && entitySchema.reverseRelationships) || [];

    // If nothing to show at all, skip the whole section
    if (fks.length === 0 && rrs.length === 0) return;

    var sectionTitle = el('div', { class: 'dn-insp-section-title', text: 'Relationships' });
    body.appendChild(sectionTitle);

    var relWrap = el('div', { class: 'dn-insp-relationships' });

    // ----- Forward (parents) -----
    var forwardRows = [];
    fks.forEach(function (fk) {
      var v = sel.row[fk.column];
      if (v == null || v === '') return; // skip null FKs
      var parts = fk.references.split('.');
      var targetEntity = parts[0];
      var targetCol = parts[1];
      forwardRows.push({ fk: fk, value: v, targetEntity: targetEntity, targetCol: targetCol });
    });

    if (forwardRows.length) {
      relWrap.appendChild(el('div', {
        class: 'dn-insp-rel-subheader',
        text: '↑ Forward (parents)'
      }));
      forwardRows.forEach(function (r) {
        var row = el('div', { class: 'dn-insp-rel-row dn-insp-rel-forward' });
        row.appendChild(el('span', { class: 'dn-insp-rel-col', text: r.fk.column }));
        row.appendChild(el('span', { class: 'dn-insp-rel-arrow', text: ' → ' }));
        var link = el('a', {
          class: 'dn-insp-rel-link dn-cell-fk',
          href: '#',
          'data-action': 'fk-back',
          'data-target-entity': r.targetEntity,
          'data-target-column': r.targetCol,
          'data-target-value': r.value,
          'data-source-card-id': sel.cardId,
          'data-source-row-id': sel.rowId,
          text: String(r.value)
        });
        link.title = r.targetEntity + '.' + r.targetCol + ' = ' + r.value;
        row.appendChild(link);
        relWrap.appendChild(row);
      });
    }

    // ----- Reverse (children) -----
    if (rrs.length) {
      relWrap.appendChild(el('div', {
        class: 'dn-insp-rel-subheader',
        text: '↓ Reverse (children)'
      }));
      var pkVal = sel.row[entitySchema.pk];
      rrs.forEach(function (rr) {
        var parts = rr.via.split('.');
        var childEntity = parts[0];
        var childFkCol = parts[1];

        var row = el('div', { class: 'dn-insp-rel-row dn-insp-rel-reverse' });
        row.appendChild(el('span', { class: 'dn-insp-rel-col', text: childEntity }));

        var countSpan = el('span', { class: 'dn-insp-rel-count', text: '· …' });
        row.appendChild(countSpan);

        var opener = el('a', {
          class: 'dn-insp-rel-link dn-cell-rev',
          href: '#',
          'data-action': 'rev-open',
          'data-target-entity': childEntity,
          'data-target-column': childFkCol,
          'data-target-value': pkVal == null ? '' : String(pkVal),
          'data-source-card-id': sel.cardId,
          'data-source-row-id': pkVal == null ? '' : String(pkVal),
          'data-source-column': rr.name,
          text: 'open →'
        });
        row.appendChild(opener);
        relWrap.appendChild(row);

        // Lazy count fetch
        var ckey = sel.entity + '|' + entitySchema.pk + '=' + String(pkVal) + '|' + childEntity + '|' + childFkCol;
        var cached = revRelCountCache[ckey];
        if (typeof cached === 'number') {
          countSpan.textContent = '· ' + cached + ' row' + (cached === 1 ? '' : 's');
        } else if (cached === '?') {
          countSpan.textContent = '· ?';
        } else if (cached === 'loading') {
          // already in flight from a previous render; will refresh when settled
        } else {
          revRelCountCache[ckey] = 'loading';
          fetchReverseCount(childEntity, childFkCol, pkVal)
            .then(function (n) {
              revRelCountCache[ckey] = n;
              // If a different Inspector record is now displayed, do nothing
              if (myRenderId !== inspectorRenderId) return;
              countSpan.textContent = '· ' + n + ' row' + (n === 1 ? '' : 's');
            })
            .catch(function () {
              revRelCountCache[ckey] = '?';
              if (myRenderId !== inspectorRenderId) return;
              countSpan.textContent = '· ?';
            });
        }
      });
    }

    body.appendChild(relWrap);
  }

  function fetchReverseCount(entity, fkCol, value) {
    var sb = getSupabase();
    if (!sb) return Promise.reject(new Error('No Supabase client'));
    return sb.from(entity)
      .select('*', { count: 'exact', head: true })
      .eq(fkCol, value)
      .then(function (res) {
        if (res.error) throw new Error(res.error.message);
        return res.count == null ? 0 : res.count;
      });
  }

  // Render a JSONB / array tree node, recursively collapsible.
  // depth: int, used to limit auto-expand depth (top-level expanded by default)
  function renderTree(value, depth) {
    var wrapper = el('div', { class: 'dn-insp-tree' });
    if (value == null) {
      wrapper.appendChild(el('span', { class: 'dn-insp-tree-prim is-null', text: 'null' }));
      return wrapper;
    }
    if (typeof value !== 'object') {
      var cls = 'dn-insp-tree-prim';
      if (typeof value === 'string') cls += ' is-string';
      else if (typeof value === 'number') cls += ' is-number';
      wrapper.appendChild(el('span', {
        class: cls,
        text: typeof value === 'string' ? '"' + value + '"' : String(value)
      }));
      return wrapper;
    }

    var isArr = Array.isArray(value);
    var keys = isArr ? value.map(function (_, i) { return i; }) : Object.keys(value);
    var label = isArr ? '[' + keys.length + ']' : '{' + keys.length + '}';

    var toggle = el('span', {
      class: 'dn-insp-tree-toggle',
      'data-action': 'tree-toggle',
      text: depth === 0 ? '▼' : '▶'
    });
    wrapper.appendChild(toggle);
    wrapper.appendChild(document.createTextNode(' ' + label + ' '));

    var inner = el('div', { class: 'dn-insp-tree-node' });
    keys.forEach(function (k) {
      var line = el('div');
      line.appendChild(el('span', { class: 'dn-insp-tree-key', text: String(k) + ': ' }));
      var childVal = value[k];
      if (childVal && typeof childVal === 'object') {
        line.appendChild(renderTree(childVal, depth + 1));
      } else if (childVal == null) {
        line.appendChild(el('span', { class: 'dn-insp-tree-prim is-null', text: 'null' }));
      } else if (typeof childVal === 'string') {
        line.appendChild(el('span', { class: 'dn-insp-tree-prim is-string', text: '"' + childVal + '"' }));
      } else if (typeof childVal === 'number') {
        line.appendChild(el('span', { class: 'dn-insp-tree-prim is-number', text: String(childVal) }));
      } else {
        line.appendChild(el('span', { class: 'dn-insp-tree-prim', text: String(childVal) }));
      }
      inner.appendChild(line);
    });
    if (depth > 0) inner.style.display = 'none';
    wrapper.appendChild(inner);
    return wrapper;
  }

  // --- Session column management ---

  function addSessionColumn(entity, col) {
    if (!entity || !col) return;
    // Only the title cell is structural now (nav columns moved to the Inspector).
    if (col === TITLE_KEY) return;
    if (!sessionGridColumns[entity]) sessionGridColumns[entity] = [];
    if (sessionGridColumns[entity].indexOf(col) === -1) {
      sessionGridColumns[entity].push(col);
    }
    renderAll();
    renderInspector();
  }

  function removeSessionColumn(entity, col) {
    if (!entity || !col) return;
    var arr = sessionGridColumns[entity];
    if (!arr) return;
    var idx = arr.indexOf(col);
    if (idx !== -1) arr.splice(idx, 1);
    renderAll();
    renderInspector();
  }

  // --- Entry-table picker ---

  function buildEntryPicker() {
    var host = document.getElementById('dn-entry-picker');
    if (!host) return;
    host.innerHTML = '';
    var label = el('label', { class: 'dn-entry-label', for: 'dn-entry-select', text: 'Open a table' });
    var select = el('select', { id: 'dn-entry-select', class: 'dn-entry-select' });
    ALL_TABLES.forEach(function (t) {
      var opt = el('option', { value: t, text: t });
      if (t === entryTable) opt.setAttribute('selected', 'selected');
      select.appendChild(opt);
    });
    select.addEventListener('change', function () {
      entryTable = select.value;
      // Reset canvas to a single new entry card
      openCards = [];
      cardCounter = 0;
      cardCounter++;
      openCards.push({
        id: 'card-' + cardCounter,
        entity: entryTable,
        filter: null,
        sourceCardId: null,
        sourceRowId: null,
        sourceColumn: null,
        relationKind: null,
        activeRowId: null
      });
      renderAll();
    });
    host.appendChild(label);
    host.appendChild(select);
  }

  // --- Initialisation ---

  function initDataNav() {
    if (initialised) return;
    var cards = document.getElementById('dn-cards');
    if (!cards) return;
    initialised = true;

    // Seed initial card with the entry table (default: analogue_library)
    openCards.push({
      id: 'card-' + (++cardCounter),
      entity: entryTable,
      filter: null,
      sourceCardId: null,
      sourceRowId: null,
      sourceColumn: null,
      relationKind: null,
      activeRowId: null
    });

    buildEntryPicker();
    renderAll();

    var pane = document.getElementById('pane-datanav');
    if (pane) {
      pane.addEventListener('click', onCanvasClick);
      pane.addEventListener('dblclick', onCanvasDblClick);
      pane.addEventListener('contextmenu', onCanvasContextMenu);
      pane.addEventListener('mouseover', onCardTitleHover);
      pane.addEventListener('mouseout', onCardTitleLeave);
    }

    var wrap = document.querySelector('.dn-canvas-wrap');
    if (wrap) wrap.addEventListener('scroll', scheduleRedraw, { passive: true });

    window.addEventListener('resize', scheduleRedraw);

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () { scheduleRedraw(); });
      ro.observe(document.getElementById('dn-canvas'));
    }

    // Initial Inspector render (empty state)
    renderInspector();
  }

  function checkPaneActive() {
    var pane = document.getElementById('pane-datanav');
    if (pane && pane.classList.contains('active')) {
      initDataNav();
      requestAnimationFrame(function () {
        renderAll();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var observer = new MutationObserver(checkPaneActive);
    observer.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });
    checkPaneActive();
  });

})();

/* =====================================================================
   Copy-to-clipboard buttons on <pre><code> blocks
   Injected at runtime; no HTML changes required. Idempotent — safe to
   call repeatedly as new <pre> blocks appear (e.g. after lazy markdown
   render on first pane activation).
   ===================================================================== */

(function () {
  'use strict';

  var COPY_LABEL = 'Copy';
  var COPIED_LABEL = 'Copied';
  var FAILED_LABEL = 'Copy failed';
  var REVERT_MS = 1500;

  function copyTextFallback(text) {
    // Older-browser / non-secure-context fallback. Uses a transient
    // textarea + document.execCommand('copy'). Returns true on success.
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'absolute';
    ta.style.left = '-9999px';
    ta.style.top = '0';
    document.body.appendChild(ta);
    var prevSelection = document.getSelection().rangeCount > 0
      ? document.getSelection().getRangeAt(0)
      : null;
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(ta);
    if (prevSelection) {
      var sel = document.getSelection();
      sel.removeAllRanges();
      sel.addRange(prevSelection);
    }
    return ok;
  }

  function flashLabel(btn, label) {
    btn.textContent = label;
    btn.disabled = true;
    setTimeout(function () {
      btn.textContent = COPY_LABEL;
      btn.disabled = false;
    }, REVERT_MS);
  }

  function onCopyClick(e) {
    var btn = e.currentTarget;
    var pre = btn.parentNode;
    if (!pre) return;
    var code = pre.querySelector('code');
    var text = (code ? code.textContent : pre.textContent) || '';

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        flashLabel(btn, COPIED_LABEL);
      }).catch(function () {
        // Promise rejected (permissions, insecure context, etc.) — try sync fallback
        var ok = copyTextFallback(text);
        flashLabel(btn, ok ? COPIED_LABEL : FAILED_LABEL);
      });
    } else {
      var ok = copyTextFallback(text);
      flashLabel(btn, ok ? COPIED_LABEL : FAILED_LABEL);
    }
  }

  function injectCopyButtons(root) {
    var scope = root || document;
    var pres = scope.querySelectorAll('pre');
    for (var i = 0; i < pres.length; i++) {
      var pre = pres[i];
      // Idempotency — skip if a button already exists
      if (pre.querySelector(':scope > .copy-btn')) continue;
      // Only attach to <pre> blocks that actually wrap a <code> element;
      // skip JSON-sample and other purely-decorative <pre> blocks that
      // have their own treatment and no <code> child.
      if (!pre.querySelector('code')) continue;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-btn';
      btn.textContent = COPY_LABEL;
      btn.setAttribute('aria-label', 'Copy code to clipboard');
      btn.addEventListener('click', onCopyClick);
      pre.appendChild(btn);
    }
  }

  // Initial sweep on DOM ready
  function init() {
    injectCopyButtons(document);

    // Re-sweep whenever new content appears (e.g. lazy markdown render
    // on first activation of a pane). MutationObserver scoped to the
    // content area is enough — sidebar/header never grow code blocks.
    var content = document.querySelector('.content') || document.body;
    if (typeof MutationObserver !== 'undefined') {
      var mo = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          var m = mutations[i];
          if (m.addedNodes && m.addedNodes.length) {
            for (var j = 0; j < m.addedNodes.length; j++) {
              var node = m.addedNodes[j];
              if (node.nodeType !== 1) continue;
              if (node.tagName === 'PRE' || (node.querySelector && node.querySelector('pre'))) {
                injectCopyButtons(node.parentNode || content);
                break;
              }
            }
          }
        }
      });
      mo.observe(content, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
