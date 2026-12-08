'use strict';

const character = (() => {
  let photo = '',
    version = 0;
  function selectedAvatar() {
    const group = $('avatars').querySelector('[name="group"]:checked').value;
    return $(group + '-portraits').querySelector('input:checked');
  }

  function targetPortrait() {
    return photo || selectedAvatar().labels[0].querySelector('img').src;
  }

  $('avatars').onchange = refreshPreview;
  // History traversal can restore radio values after pageshow, without a change event.
  window.addEventListener('pageshow', () => setTimeout(refreshPreview, 0));

  function current() {
    const selected = selectedAvatar();
    const label = $('label').value.trim();
    return {
      source: targetPortrait(),
      shareSource: photo || sharePortraits[selected.value],
      custom: Boolean(photo),
      label,
    };
  }
  function refreshPreview() {
    $('avatarLegend').textContent = photo ? 'Fallback avatar' : 'Who comes closest?';
    document.querySelectorAll('.mascot').forEach((img) => {
      img.src = targetPortrait();
      img.classList.toggle('custom', Boolean(photo));
    });
    const label = $('label').value.trim();
    for (const id of ['briefPortrait', 'lobbyPortrait']) $(id).src = targetPortrait();
    for (const id of ['briefName', 'lobbyName']) {
      $(id).textContent = label;
      $(id).hidden = !label;
    }
    document.querySelectorAll('.tag').forEach((tag) => (tag.textContent = label));
  }

  $('edit').onclick = () => $('setup').showModal();
  $('setup').addEventListener('close', () => {
    if (!$('home').hidden) $('edit').focus({ preventScroll: true });
  });
  $('label').oninput = refreshPreview;
  $('file').onchange = async () => {
    const picked = $('file').files[0];
    if (!picked) return;
    const request = ++version;
    const url = URL.createObjectURL(picked);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (request !== version) return;
      if (photo) URL.revokeObjectURL(photo);
      photo = url;
      refreshPreview();
      $('privacy').textContent = 'Your photo stays in this browser.';
    } catch {
      if (request === version)
        $('privacy').textContent = 'Couldn’t open that image. Try another photo.';
    } finally {
      if (photo !== url) URL.revokeObjectURL(url);
    }
  };
  $('reset').onclick = () => {
    version++;
    if (photo) URL.revokeObjectURL(photo);
    photo = $('file').value = $('label').value = '';
    $('privacy').textContent = 'Your photo stays in this browser.';
    refreshPreview();
  };
  return { current, refreshPreview };
})();
