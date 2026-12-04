function initListPage({ data, totalCountEl, pageSize = 50 }) {
  if (totalCountEl) totalCountEl.textContent = data.length;

  const searchEl = document.getElementById('search');
  const tbody = document.getElementById('tbody');
  const countEl = document.getElementById('count');
  const paginationEl = document.getElementById('pagination');

  const years = [...new Set(data.map(a => a.year).filter(y => y != null))].sort((a, b) => b - a);
  const yearOptions = '<option value="">Todos / All</option>' + years.map(y => `<option value="${y}">${y}</option>`).join('');
  const yearBar = document.createElement('div');
  yearBar.className = 'year-filter';
  yearBar.innerHTML = `
    <span>Ano <em class="en-inline">Year</em>:</span>
    <label>de <em class="en-inline">from</em> <select id="yearFrom">${yearOptions}</select></label>
    <label>até <em class="en-inline">to</em> <select id="yearTo">${yearOptions}</select></label>
    <button type="button" id="yearClear" class="abstract-toggle">limpar filtro <em class="en-inline">clear</em></button>
  `;
  searchEl.insertAdjacentElement('afterend', yearBar);
  const yearFromEl = document.getElementById('yearFrom');
  const yearToEl = document.getElementById('yearTo');

  let filtered = data;
  let page = 1;

  function doiOrPmid(a) {
    if (a.doi) return `<a href="https://doi.org/${a.doi}" target="_blank" rel="noopener">${a.doi}</a>`;
    if (a.pmid) return `<a href="https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/" target="_blank" rel="noopener">PMID ${a.pmid}</a>`;
    return 'n/d';
  }

  function rowHtml(a, idx) {
    const hasAbstract = a.abstract && a.abstract.trim().length > 0;
    const deposited = a.deposited_data && /sim/i.test(a.deposited_data);
    const title = (a.title || '').replace(/\.\s*$/, '');
    return `
      <tr>
        <td>${a.year ?? ''}</td>
        <td class="ref-cell">
          <b>${a.author || ''}</b>${a.n_authors > 1 ? ' et al.' : ''}: ${title}${a.journal ? `. <i>${a.journal}</i>` : ''}
          ${deposited ? '<span class="badge yes" style="margin-left:6px">dados depositados</span>' : ''}
          ${hasAbstract ? `<br><button class="abstract-toggle" data-idx="${idx}">ver resumo</button><div class="abstract-box" id="abs-${idx}">${a.abstract}</div>` : ''}
        </td>
        <td>${doiOrPmid(a)}</td>
      </tr>`;
  }

  function render() {
    const start = (page - 1) * pageSize;
    const pageItems = filtered.slice(start, start + pageSize);
    tbody.innerHTML = pageItems.map((a, i) => rowHtml(a, start + i)).join('');
    countEl.textContent = filtered.length + ' referência' + (filtered.length !== 1 ? 's' : '');

    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    paginationEl.innerHTML = `
      <button id="prevBtn" ${page <= 1 ? 'disabled' : ''}>← Anterior</button>
      <span>Página ${page} de ${totalPages}</span>
      <button id="nextBtn" ${page >= totalPages ? 'disabled' : ''}>Próxima →</button>
    `;
    document.getElementById('prevBtn').addEventListener('click', () => { page--; render(); window.scrollTo({top:0, behavior:'smooth'}); });
    document.getElementById('nextBtn').addEventListener('click', () => { page++; render(); window.scrollTo({top:0, behavior:'smooth'}); });

    tbody.querySelectorAll('.abstract-toggle').forEach(btn => {
      btn.addEventListener('click', () => {
        const box = document.getElementById('abs-' + btn.dataset.idx);
        box.classList.toggle('open');
        btn.textContent = box.classList.contains('open') ? 'ocultar resumo' : 'ver resumo';
      });
    });
  }

  function applyFilters() {
    const q = searchEl.value.toLowerCase();
    let from = yearFromEl.value ? Number(yearFromEl.value) : null;
    let to = yearToEl.value ? Number(yearToEl.value) : null;
    if (from !== null && to !== null && from > to) [from, to] = [to, from];
    filtered = data.filter(a => {
      if (from !== null && !(a.year >= from)) return false;
      if (to !== null && !(a.year <= to)) return false;
      return !q || JSON.stringify(a).toLowerCase().includes(q);
    });
    page = 1;
    render();
  }

  let debounceTimer;
  searchEl.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(applyFilters, 150);
  });
  yearFromEl.addEventListener('change', applyFilters);
  yearToEl.addEventListener('change', applyFilters);
  document.getElementById('yearClear').addEventListener('click', () => {
    yearFromEl.value = '';
    yearToEl.value = '';
    applyFilters();
  });

  render();
}
