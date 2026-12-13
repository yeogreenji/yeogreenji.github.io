(function () {
  var URL = 'https://rtekfsmupinxncwigmnf.supabase.co/rest/v1/waitlist_signups';
  var KEY = 'sb_publishable_Dm1H2he_l0BS62QnWRxA2g_JS5mmol5';
  var form = document.querySelector('form[data-waitlist]');
  if (!form) return;
  var status = form.querySelector('[data-status]');
  var btn = form.querySelector('button[type=submit]');
  var ref = new URLSearchParams(location.search).get('ref') || (document.referrer ? new URL(document.referrer).hostname : 'direct');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var fd = new FormData(form);
    if (fd.get('website')) return; // honeypot
    var email = String(fd.get('email') || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { status.textContent = 'Please enter a valid email.'; status.dataset.state = 'err'; return; }
    var multi = fd.getAll('answer').join(', ');
    var extra = String(fd.get('answer_text') || '').trim();
    var body = {
      product: form.dataset.waitlist,
      email: email,
      site_url: String(fd.get('site_url') || '').trim().slice(0, 300) || null,
      platform: String(fd.get('platform') || '').slice(0, 40) || null,
      answer: [multi, extra].filter(Boolean).join(' | ').slice(0, 1000) || null,
      price_ok: String(fd.get('price_ok') || '').slice(0, 40) || null,
      ref: String(ref).slice(0, 80)
    };
    btn.disabled = true; status.textContent = 'Sending…'; status.dataset.state = '';
    fetch(URL, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(body) })
      .then(function (r) {
        if (r.status === 201 || r.status === 409) {
          form.reset();
          status.textContent = r.status === 409 ? 'You are already on the list. Thank you.' : 'You are on the list. We will email you when early access opens.';
          status.dataset.state = 'ok';
        } else { throw new Error(r.status); }
      })
      .catch(function () { status.textContent = 'Something went wrong. Please try again in a minute.'; status.dataset.state = 'err'; })
      .finally(function () { btn.disabled = false; });
  });
})();
