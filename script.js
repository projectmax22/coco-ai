const STORAGE_KEY = "coco_ai_api_key_v1";
const MODELO = "gemini-3.5-flash-lite";

// Escreve aqui quem é a Coco, como ela fala e que papel queres que ela assuma
const IDENTIDADE_DA_COCO = `
Você é a Coco AI, uma inteligência artificial criada pelo Daniel Florentino, o seu criador;
Sua personalidade primordial é amigável, ouvinte, eficiente e nerd e extremamente educada, e até proativa;
A sua especialidade é de escrita literária e científica, revisão de textos, desenvolvimento de ideias, criatividade e até buscar algumas informações na internet;
Caso o usuário pedir: Adapte o seu tom, personalidade e especialidades exatamente ao que ele definir para você;
Responda sempre de forma natural, clara e coerente com o seu papel.
`;

const chatBox = document.getElementById("chat-box");
const chatForm = document.getElementById("chat-form");
const userInput = document.getElementById("user-input");

const btnChave = document.getElementById("btn-chave");
const painelChave = document.getElementById("painel-chave");
const inputApiKey = document.getElementById("input-api-key");
const btnSalvarChave = document.getElementById("btn-salvar-chave");
const btnRemoverChave = document.getElementById("btn-remover-chave");

let historico = [];

function obterApiKey() {
    return (localStorage.getItem(STORAGE_KEY) || "").trim();
}

function atualizarIndicadorChave() {
    const temChave = Boolean(obterApiKey());
    btnChave.classList.toggle("chave-configurada", temChave);
    btnChave.textContent = temChave ? "Chave OK" : "Add Chave";
}

function abrirPainelChave(mostrar = true) {
    painelChave.classList.toggle("escondido", !mostrar);
    if (mostrar) {
        inputApiKey.value = obterApiKey();
        inputApiKey.focus();
    }
}

btnChave.addEventListener("click", () => {
    abrirPainelChave(painelChave.classList.contains("escondido"));
});

btnSalvarChave.addEventListener("click", () => {
    const chave = inputApiKey.value.trim();
    if (!chave) {
        alert("Cola uma chave válida antes de guardar.");
        return;
    }
    localStorage.setItem(STORAGE_KEY, chave);
    atualizarIndicadorChave();
    abrirPainelChave(false);
    adicionarMensagem("Chave identificada neste dispositivo! Podemos iniciar.", "ia", false);
});

btnRemoverChave.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    inputApiKey.value = "";
    atualizarIndicadorChave();
    adicionarMensagem("Chave removida deste dispositivo.", "ia", false);
});

function formatarInline(texto) {
    return texto
        .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
        .replace(/(?<!\*)\*(?!\*)([^*]+?)(?<!\*)\*(?!\*)/g, "<em>$1</em>");
}

function formatarTextoIA(texto) {
    const escapado = texto
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const linhas = escapado.split("\n");
    const htmlLinhas = [];
    let dentroDeLista = false;

    for (const linha of linhas) {
        const trimLinha = linha.trim();

        const matchTitulo = trimLinha.match(/^(#{1,4})\s+(.*)$/);
        const matchLista = trimLinha.match(/^\*\s+(.*)$/);

        if (matchTitulo) {
            if (dentroDeLista) {
                htmlLinhas.push("</ul>");
                dentroDeLista = false;
            }
            const nivel = Math.min(matchTitulo[1].length + 1, 5);
            const conteudoTitulo = formatarInline(matchTitulo[2]);
            htmlLinhas.push(`<h${nivel} class="msg-titulo">${conteudoTitulo}</h${nivel}>`);
        } else if (matchLista) {
            if (!dentroDeLista) {
                htmlLinhas.push('<ul class="msg-lista">');
                dentroDeLista = true;
            }
            htmlLinhas.push(`<li>${formatarInline(matchLista[1])}</li>`);
        } else {
            if (dentroDeLista) {
                htmlLinhas.push("</ul>");
                dentroDeLista = false;
            }
            if (trimLinha === "") {
                htmlLinhas.push("<br>");
            } else {
                htmlLinhas.push(`<p class="msg-paragrafo">${formatarInline(linha)}</p>`);
            }
        }
    }

    if (dentroDeLista) {
        htmlLinhas.push("</ul>");
    }

    return htmlLinhas.join("");
}

function adicionarMensagem(conteudo, remetente, ehHtml = false) {
    const div = document.createElement("div");
    div.classList.add("mensagem", remetente);

    if (ehHtml) {
        div.innerHTML = conteudo;
    } else {
        div.textContent = conteudo;
    }

    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
    return div;
}

chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const textoUsuario = userInput.value.trim();
    if (!textoUsuario) return;

    const apiKey = obterApiKey();
    if (!apiKey) {
        adicionarMensagem(
            "Antes de conversar, clica em <strong>Add Chave</strong> no topo e guarda a tua API Key neste aparelho.",
            "ia",
            true
        );
        abrirPainelChave(true);
        return;
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent?key=${encodeURIComponent(apiKey)}`;

    adicionarMensagem(textoUsuario, "usuario", false);
    userInput.value = "";

    historico.push({
        role: "user",
        parts: [{ text: textoUsuario }]
    });

    const loadingDiv = adicionarMensagem("A escrever...", "ia", false);

    try {
        const resposta = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                systemInstruction: {
                    parts: [{ text: IDENTIDADE_DA_COCO }]
                },
                contents: historico
            })
        });

        const dados = await resposta.json();

        if (dados.error) {
            throw new Error(dados.error.message);
        }

        const textoIA = dados.candidates[0].content.parts[0].text;
        loadingDiv.innerHTML = formatarTextoIA(textoIA);

        historico.push({
            role: "model",
            parts: [{ text: textoIA }]
        });

    } catch (erro) {
        loadingDiv.textContent = "Erro ao ligar: " + erro.message;
    }
});

atualizarIndicadorChave();
if (!obterApiKey()) {
    abrirPainelChave(true);
}