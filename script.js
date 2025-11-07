// IIFE para encapsular o código
(function () {
	// tema: inicialização e toggle
	const THEME_KEY = 'nekos_theme_v1';
	const body = document.body;
	const toggleBtn = document.getElementById('themeToggle');

	function applyTheme(name) {
		if (name === 'light') {
			body.classList.remove('dark');
			body.classList.add('light');
			if (toggleBtn) toggleBtn.textContent = '☼', toggleBtn.setAttribute('aria-pressed','false');
		} else {
			body.classList.remove('light');
			body.classList.add('dark');
			if (toggleBtn) toggleBtn.textContent = '☾', toggleBtn.setAttribute('aria-pressed','true');
		}
	}

	// carga preferência
	const saved = localStorage.getItem(THEME_KEY) || 'dark';
	applyTheme(saved);

	// listener
	if (toggleBtn) {
		toggleBtn.addEventListener('click', () => {
			const current = body.classList.contains('light') ? 'light' : 'dark';
			const next = current === 'light' ? 'dark' : 'light';
			localStorage.setItem(THEME_KEY, next);
			applyTheme(next);
		});
	}

	// restante do script: busca de imagens e render (mantido)
	const form = document.getElementById('searchForm');
	const resultsEl = document.getElementById('results');
	const statusEl = document.getElementById('status');

	if (!form || !resultsEl || !statusEl) {
		console.error('Elementos necessários não encontrados no DOM.');
		return;
	}

	function clearResults() {
		resultsEl.innerHTML = '';
	}

	function renderImage(url, title) {
		const li = document.createElement('li');
		li.className = 'result';

		const img = document.createElement('img');
		img.src = url;
		img.alt = title || 'imagem';
		img.loading = 'lazy';
		li.appendChild(img);

		const info = document.createElement('div');
		info.className = 'info';
		const h3 = document.createElement('h3');
		h3.textContent = title || '';
		info.appendChild(h3);

		const a = document.createElement('a');
		a.href = url;
		a.target = '_blank';
		a.rel = 'noopener noreferrer';
		a.textContent = 'Abrir';
		info.appendChild(a);

		li.appendChild(info);
		resultsEl.appendChild(li);
	}

	async function fetchOne(endpoint) {
		const maxTries = 3;
		for (let attempt = 1; attempt <= maxTries; attempt++) {
			const url = `https://nekos.best/api/v2/${endpoint}`;
			const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
			// se endpoint não existe -> 404: retornar null para que o loop superior lide com isso
			if (res.status === 404) {
				console.warn(`Endpoint "${endpoint}" não encontrado (404).`);
				return null;
			}
			if (!res.ok) {
				// para outros erros, tente novamente algumas vezes, depois lance
				if (attempt < maxTries) {
					console.warn(`Tentativa ${attempt} falhou (${res.status}). tentando novamente...`);
					await new Promise(r => setTimeout(r, 300));
					continue;
				}
				throw new Error(`Erro na API: ${res.status}`);
			}
			const data = await res.json();
			if (Array.isArray(data.results) && data.results.length > 0) {
				const r = data.results[0];
				return r.url || r.image || r[Object.keys(r).find(k => /url|image/.test(k))] || null;
			}
			return data.url || data.image || null;
		}
		return null;
	}

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		clearResults();
		const endpointEl = document.getElementById('endpoint');
		const countEl = document.getElementById('count');
		const endpoint = endpointEl ? endpointEl.value : '';
		const count = countEl ? parseInt(countEl.value, 10) || 1 : 1;

		if (!endpoint) {
			statusEl.textContent = 'Selecione um endpoint.';
			return;
		}

		statusEl.textContent = 'Buscando...';
		const urls = [];
		let attempts = 0;
		const maxAttempts = Math.max(5, count * 3); // limite global de tentativas
		try {
			while (urls.length < count && attempts < maxAttempts) {
				attempts++;
				const imgUrl = await fetchOne(endpoint);
				if (imgUrl) urls.push(imgUrl);
				// se endpoint devolve consistentemente null (ex: 404), saia cedo
				if (attempts >= 3 && urls.length === 0) break;
			}
			if (urls.length === 0) {
				statusEl.textContent = 'Nenhuma imagem encontrada (possível problema no endpoint).';
				return;
			}
			statusEl.textContent = `Exibindo ${urls.length} imagem(ns).`;
			urls.forEach(u => renderImage(u, endpoint));
		} catch (err) {
			console.error(err);
			statusEl.textContent = 'Erro ao buscar imagens: ' + (err.message || err);
		}
	});
})();