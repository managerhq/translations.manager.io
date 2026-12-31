// Filters the table on the page: by text typed into the box, and by "Only missing" on a language page.
(function () {
    var filter = document.getElementById('filter');
    if (!filter) return;
    var onlyMissing = document.getElementById('only-missing');
    var noResults = document.getElementById('no-results');
    var rows = Array.prototype.slice.call(document.querySelectorAll('tr[data-row]'));
    var texts = null;

    function apply() {
        // Read once, on first use, so a page nobody filters costs nothing.
        if (!texts) texts = rows.map(function (row) { return row.textContent.toLowerCase(); });
        var query = filter.value.trim().toLowerCase();
        var missing = onlyMissing && onlyMissing.checked;
        var shown = 0;
        rows.forEach(function (row, i) {
            var show = (!query || texts[i].indexOf(query) !== -1) && (!missing || row.hasAttribute('data-missing'));
            row.hidden = !show;
            if (show) shown++;
        });
        noResults.hidden = shown > 0;
    }

    filter.addEventListener('input', apply);
    if (onlyMissing) onlyMissing.addEventListener('change', apply);
    if (filter.value || (onlyMissing && onlyMissing.checked)) apply();
})();
