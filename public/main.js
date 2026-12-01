// IPSVM Studio — formulário de contato (progressive enhancement).
// Sem JS, o form faz POST normal para /api/contact e a API redireciona de volta.
(function () {
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  var form = document.getElementById('contact-form');
  var status = document.getElementById('form-status');
  if (!form || !status) return;

  // Retorno do fluxo sem JS (?contato=ok|erro)
  var params = new URLSearchParams(window.location.search);
  if (params.get('contato') === 'ok') setStatus('Mensagem enviada. Respondemos em breve.', 'ok');
  if (params.get('contato') === 'erro') setStatus('Não foi possível enviar. Tente de novo ou escreva para contato@ipsvm.studio.', 'error');

  function setStatus(text, kind) {
    status.textContent = text;
    status.className = 'form__status' + (kind ? ' is-' + kind : '');
  }

  function validate() {
    var firstInvalid = null;
    ['name', 'email', 'message'].forEach(function (id) {
      var el = form.elements[id];
      var ok = el.checkValidity() && el.value.trim().length > 0;
      el.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (!ok && !firstInvalid) firstInvalid = el;
    });
    if (firstInvalid) {
      firstInvalid.focus();
      setStatus('Confira os campos destacados: nome, e-mail válido e uma mensagem com pelo menos 10 caracteres.', 'error');
      return false;
    }
    return true;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!validate()) return;

    var button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    setStatus('Enviando…');

    var payload = {
      name: form.elements.name.value,
      email: form.elements.email.value,
      company: form.elements.company.value,
      message: form.elements.message.value,
      website: form.elements.website.value
    };

    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error(data.error || 'Falha no envio');
          return data;
        });
      })
      .then(function () {
        form.reset();
        setStatus('Mensagem enviada. Respondemos em breve.', 'ok');
      })
      .catch(function (err) {
        setStatus((err && err.message ? err.message + '. ' : '') + 'Se preferir, escreva para contato@ipsvm.studio.', 'error');
      })
      .finally(function () {
        button.disabled = false;
      });
  });
})();
