// Producao usa sempre a API da Hostinger. Em desenvolvimento mantemos a
// variavel local para permitir testar contra localhost ou outro servidor.
var API_BASE = process.env.NODE_ENV === "production"
  ? "https://apikamgest.store"
  : process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

var api = {
  baseURL: API_BASE,

  // Ficheiros legados em /uploads exigem autenticacao no backend. Como <img>
  // e <a href> nao enviam o header Authorization, anexamos o token ao endereco.
  // URLs externas (Cloudinary) sao devolvidas sem alteracao.
  urlComToken: function (url) {
    if (!url) return "";
    var u = String(url);
    if (/^https?:\/\//i.test(u)) return u;
    var absoluta = this.baseURL + (u.charAt(0) === "/" ? "" : "/") + u;
    var token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) return absoluta;
    return absoluta + (absoluta.indexOf("?") === -1 ? "?" : "&") + "token=" + encodeURIComponent(token);
  },

  getHeaders: function () {
    if (typeof window !== "undefined") {
      var token = localStorage.getItem("token");
      var headers = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = "Bearer " + token;
      }
      return headers;
    }
    return { "Content-Type": "application/json" };
  },

  request: async function (method, endpoint, data) {
    var url = this.baseURL + endpoint;
    var options = {
      method: method,
      headers: this.getHeaders(),
    };

    if (data && (method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE")) {
      options.body = JSON.stringify(data);
    }

    try {
      var response = await fetch(url, options);
      var json = await response.json();

      if (response.status === 401) {
        // Nos proprios logins o 401 significa credenciais erradas: mostrar a
        // mensagem em vez de recarregar a pagina.
        var ehLogin = endpoint === "/auth/login" || endpoint === "/api/plataforma/login" || endpoint === "/auth/2fa/verificar";
        if (!ehLogin && typeof window !== "undefined") {
          localStorage.removeItem("token");
          localStorage.removeItem("utilizador");
          var naPlataforma = window.location.pathname.indexOf("/plataforma") === 0;
          window.location.href = naPlataforma ? "/plataforma/login" : "/login";
        }
        var errLogin = new Error(json.error || "Sessão expirada");
        errLogin.status = response.status;
        errLogin.data = json;
        throw errLogin;
      }

      if (!response.ok) {
        var err = new Error(json.error || (json.detalhes ? json.detalhes.join(", ") : "Erro na requisição"));
        err.status = response.status;
        err.data = json;
        throw err;
      }

      return json;
    } catch (e) {
      if (e.message === "Failed to fetch") {
        throw new Error("Erro de conexão com o servidor");
      }
      throw e;
    }
  },

  get: function (endpoint) {
    return this.request("GET", endpoint);
  },

  post: function (endpoint, data) {
    return this.request("POST", endpoint, data);
  },

  put: function (endpoint, data) {
    return this.request("PUT", endpoint, data);
  },

  patch: function (endpoint, data) {
    return this.request("PATCH", endpoint, data);
  },

  delete: function (endpoint) {
    return this.request("DELETE", endpoint);
  },

  // `metodo` permite reutilizar o upload para PUT (ex.: registo de avaliação
  // com anexo). Por omissão mantém-se POST, compatível com os chamadores atuais.
  upload: async function (endpoint, formData, metodo) {
    var url = this.baseURL + endpoint;
    var token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    var headers = {};
    if (token) {
      headers["Authorization"] = "Bearer " + token;
    }

    try {
      var response = await fetch(url, {
        method: metodo || "POST",
        headers: headers,
        body: formData,
      });
      var json = await response.json();

      if (!response.ok) {
        var errUpload = new Error(json.error || "Erro no upload");
        errUpload.status = response.status;
        errUpload.data = json;
        throw errUpload;
      }

      return json;
    } catch (e) {
      if (e.message === "Failed to fetch") {
        throw new Error("Erro de conexão com o servidor");
      }
      throw e;
    }
  },

  downloadFile: async function (endpoint, filename, erroPadrao) {
    var url = this.baseURL + endpoint;
    var token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    var headers = {};
    if (token) {
      headers["Authorization"] = "Bearer " + token;
    }

    var response = await fetch(url, { headers: headers });
    if (!response.ok) {
      var errMsg = erroPadrao || "Erro ao gerar ficheiro";
      try {
        var erroJson = await response.json();
        if (erroJson && erroJson.error) errMsg = erroJson.error;
      } catch (e) { /* resposta nao JSON */ }
      throw new Error(errMsg);
    }

    var blob = await response.blob();
    var blobUrl = window.URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = blobUrl;
    a.download = filename || "documento";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(blobUrl);
  },

  // Vai buscar o conteudo de um ficheiro (com o token, porque o servidor exige
  // autenticacao) e devolve-o como blob. Serve para previas e para abrir numa
  // nova aba sem precisar de meter o token no endereco.
  getBlob: async function (endpoint, erroPadrao) {
    var url = this.baseURL + endpoint;
    var token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    var headers = {};
    if (token) {
      headers["Authorization"] = "Bearer " + token;
    }

    var response = await fetch(url, { headers: headers });
    if (!response.ok) {
      var errMsg = erroPadrao || "Erro ao obter o documento";
      try {
        var erroJson = await response.json();
        if (erroJson && erroJson.error) errMsg = erroJson.error;
      } catch (e) { /* resposta nao JSON */ }
      throw new Error(errMsg);
    }

    return await response.blob();
  },

  downloadPdf: async function (endpoint, filename) {
    return this.downloadFile(endpoint, filename || "documento.pdf", "Erro ao gerar PDF");
  },

  downloadExcel: async function (endpoint, filename) {
    return this.downloadFile(endpoint, filename || "documento.xlsx", "Erro ao gerar Excel");
  },
};

export default api;
