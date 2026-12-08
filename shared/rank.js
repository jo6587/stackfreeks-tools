// /shared/rank.js — 랭킹 API 클라이언트. 로그인 없이 닉네임 + 이 기기에만 저장되는 무작위 번호(sf-device).
// 서버: rank-api/server.py (rank.stackfreeks.com). 로컬 확인은 ?api=http://127.0.0.1:포트 (localhost 주소만 받는다).
window.SFRank = (function () {
  var q = new URLSearchParams(location.search).get('api');
  var API = q && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(q) ? q : 'https://rank.stackfreeks.com';
  var EN = document.documentElement.lang === 'en';
  function T(ko, en) { return EN ? en : ko; }
  var WHY = {
    'bad nick': T('닉네임은 한글·영문·숫자·밑줄로 12자까지예요.', 'Nicknames are up to 12 letters, numbers or underscores.'),
    'bad token': T('이 판은 이미 올렸거나 너무 오래됐어요. 한 판 더 해요.', 'This round was already sent or is too old. Play one more.'),
    'bad timing': T('판이 너무 빨리 끝났거나 너무 오래됐어요. 한 판 더 해요.', 'That round ended too fast or took too long. Play one more.')
  };
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function device() {
    var d = get('sf-device');
    if (!d) {
      d = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function () { return (Math.random() * 16 | 0).toString(16); });
      set('sf-device', d);
    }
    return d;
  }
  function post(path, body) {
    return fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  }
  function digits(n) {
    var s = String(Math.min(999, n)).padStart(3, '0');
    return '<span class="digits" aria-label="' + n + 'ml"><b>' + s[0] + '</b><b>' + s[1] + '</b><b>' + s[2] + '</b><small>ml</small></span>';
  }
  // 기록이 없거나 서버가 멀어도 다섯 줄 자리는 그대로 둔다
  function ghost(ol, msg) {
    var h = '';
    for (var i = 1; i <= 5; i++) h += '<li class="ghost" aria-hidden="true"><span class="rank-no">' + i + '</span><span class="rank-nick">—</span><span class="digits"><b>–</b><b>–</b><b>–</b><small>ml</small></span></li>';
    ol.innerHTML = h + '<li class="empty">' + msg + '</li>';
  }
  return {
    api: API,
    nick: function () { return get('sf-nick') || ''; },
    best: function (game, err) {  // 이 기기 최고 기록(작을수록 좋다)을 갱신하고 돌려준다
      var k = 'sf-best-' + game, b = get(k);
      b = b === null ? err : Math.min(+b, err);
      set(k, b); return b;
    },
    start: function (game) {
      return post('/start', { game: game }).then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { return j && j.token; }).catch(function () { return null; });
    },
    submit: function (game, token, nick, data) {
      nick = (nick || '').trim(); set('sf-nick', nick);
      var body = Object.assign({ token: token, game: game, nick: nick, device: device() }, data);
      return post('/submit', body).then(function (r) {
        if (r.status === 429) return { ok: false, message: T('잠깐 쉬었다가 다시 올려 주세요.', 'Take a short break, then send it again.') };
        return r.json().then(function (j) { return r.ok ? { ok: true, data: j } : { ok: false, message: WHY[j.error] || T('기록이 올라가지 않았어요(', 'Your record was not saved (') + j.error + ').' }; });
      }).catch(function () { return { ok: false, message: T('랭킹 서버에 닿지 않아요. 잠시 뒤에 다시 해 주세요.', 'Can’t reach the ranking server. Please try again in a bit.') }; });
    },
    renderTop: function (game, ol, n) {
      return fetch(API + '/top?game=' + encodeURIComponent(game)).then(function (r) { return r.json(); }).then(function (j) {
        var rows = (j.rows || []).slice(0, n || 20);
        ol.textContent = '';
        if (!rows.length) { ghost(ol, T('아직 기록이 없어요. 첫 기록의 주인공이 돼요.', 'No records yet. Yours could be the first.')); return; }
        rows.forEach(function (r, i) {
          var li = document.createElement('li');
          li.innerHTML = '<span class="rank-no">' + (i + 1) + '</span><span class="rank-nick"></span>' + digits(r.err);
          li.querySelector('.rank-nick').textContent = r.nick;
          ol.append(li);
        });
      }).catch(function () { ghost(ol, T('랭킹 서버에 닿지 않아요. 게임은 그대로 할 수 있어요.', 'Can’t reach the ranking server. The game still works.')); });
    }
  };
})();
