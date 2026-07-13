/*
----------------------------------------------------
HEPCO Search Engine
Version : 1.2
Part 1/3
----------------------------------------------------
*/

(function ($) {

"use strict";

const HS = {

    timer: null,

    delay: 250,

    currentIndex: -1,

    items: $(),

    keyword: "",

    cache: {},

    init: function () {

        this.bindInput();

        this.bindKeyboard();

        this.bindMouse();

        this.bindShortcut();

    },

    bindInput: function () {

        const self = this;

        $("#hs-search-input").on("keyup", function (e) {

            if (
                e.key === "ArrowUp" ||
                e.key === "ArrowDown" ||
                e.key === "Enter" ||
                e.key === "Escape" ||
                e.key === "Home" ||
                e.key === "End" ||
                e.key === "PageUp" ||
                e.key === "PageDown"
            ) {
                return;
            }

            clearTimeout(self.timer);

            self.keyword = $(this).val().trim();

            self.timer = setTimeout(function () {

                if (self.keyword.length < 2) {

                    self.hide();

                    return;

                }

                self.search(self.keyword);

            }, self.delay);

        });

    },

    bindKeyboard: function () {

        const self = this;

        $("#hs-search-input").on("keydown", function (e) {

            if ($("#hs-search-result").is(":hidden"))
                return;

            switch (e.key) {

                case "ArrowDown":

                    e.preventDefault();

                    self.next();

                    break;

                case "ArrowUp":

                    e.preventDefault();

                    self.prev();

                    break;

                case "Home":

                    e.preventDefault();

                    self.first();

                    break;

                case "End":

                    e.preventDefault();

                    self.last();

                    break;

                case "PageDown":

                    e.preventDefault();

                    self.pageDown();

                    break;

                case "PageUp":

                    e.preventDefault();

                    self.pageUp();

                    break;

                case "Enter":

                    if (self.currentIndex >= 0) {

                        e.preventDefault();

                        self.items.eq(self.currentIndex).trigger("click");

                    }

                    break;

                case "Escape":

                    self.hide();

                    break;

            }

        });

    },

    bindMouse: function () {

        const self = this;

        $(document).on("click", ".hs-item", function () {

            const page = $(this).data("page");

            if (!page)
                return;

            location.href =
                "f?p=" +
                $v("pFlowId") +
                ":" +
                page +
                ":" +
                $v("pInstance");

        });

        $(document).mouseup(function (e) {

            if (!$(e.target).closest("#hs-search-box").length) {

                self.hide();

            }

        });

    },

    bindShortcut: function () {

        document.addEventListener("keydown", function (e) {

            if (e.ctrlKey && e.code === "KeyK") {

                e.preventDefault();

                e.stopImmediatePropagation();

                const input = document.getElementById("hs-search-input");

                if (input) {

                    input.focus();

                    input.select();

                }

            }

        }, true);

    },

    hide: function () {

        $("#hs-search-result")
            .hide()
            .empty();

        this.currentIndex = -1;

        this.items = $();

    },

    search: function (keyword) {

        const self = this;

        if (self.cache[keyword]) {

            self.build(self.cache[keyword]);

            return;

        }

        apex.server.process(

            "SEARCH_ENGINE",

            {
                x01: keyword
            },

            {

                dataType: "json",

                success: function (rows) {

                    rows = self.rank(rows || [], keyword);

                    self.cache[keyword] = rows;

                    self.build(rows);

                }

            }

        );

    },
    rank: function (rows, keyword) {

        const self = this;

        keyword = keyword.toLowerCase();

        rows.forEach(function (r) {

            let score = 0;

            const title = (r.title || "").toLowerCase();
            const desc  = (r.description || "").toLowerCase();
            const group = (r.group || "").toLowerCase();

            if (title === keyword)
                score += 1000;

            if (title.startsWith(keyword))
                score += 700;

            if (title.indexOf(keyword) >= 0)
                score += 400;

            if (group.startsWith(keyword))
                score += 250;

            if (group.indexOf(keyword) >= 0)
                score += 150;

            if (desc.indexOf(keyword) >= 0)
                score += 100;

            r._score = score;

        });

        rows.sort(function (a, b) {
            return b._score - a._score;
        });

        return rows;

    },

    highlight: function (text) {

        if (!text)
            return "";

        const k = this.keyword;

        if (!k)
            return text;

        const exp = new RegExp("(" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");

        return text.replace(exp, '<span class="hs-highlight">$1</span>');

    },

    build: function (rows) {

        const self = this;

        let html = "";

        if (!rows.length) {

            html =
                '<div class="hs-empty">موردی یافت نشد.</div>';

        } else {

            rows.forEach(function (r) {

                let icon = r.icon || "fa-folder";

                if (!icon.startsWith("fa-"))
                    icon = "fa-folder";

                html += `

<div class="hs-item" data-page="${r.page}">

    <div class="hs-icon">

        <span class="fa ${icon}"></span>

    </div>

    <div class="hs-body">

        <div class="hs-title">
            ${self.highlight(r.title || "")}
        </div>

        ${
            r.description
            ?
            `<div class="hs-desc">
                ${self.highlight(r.description)}
            </div>`
            :
            ""
        }

        ${
            r.group
            ?
            `<div class="hs-group">
                ${self.highlight(r.group)}
            </div>`
            :
            ""
        }

    </div>

</div>

`;

            });

        }

        $("#hs-search-result")
            .html(html)
            .show();

        self.items = $("#hs-search-result .hs-item");

        self.currentIndex = -1;

    },

    next: function () {

        if (!this.items.length)
            return;

        this.currentIndex++;

        if (this.currentIndex >= this.items.length)
            this.currentIndex = 0;

        this.activate();

    },

    prev: function () {

        if (!this.items.length)
            return;

        this.currentIndex--;

        if (this.currentIndex < 0)
            this.currentIndex = this.items.length - 1;

        this.activate();

    },

    first: function () {

        this.currentIndex = 0;

        this.activate();

    },

    last: function () {

        this.currentIndex = this.items.length - 1;

        this.activate();

    },
    pageDown: function () {

        if (!this.items.length)
            return;

        this.currentIndex += 5;

        if (this.currentIndex >= this.items.length)
            this.currentIndex = this.items.length - 1;

        this.activate();

    },

    pageUp: function () {

        if (!this.items.length)
            return;

        this.currentIndex -= 5;

        if (this.currentIndex < 0)
            this.currentIndex = 0;

        this.activate();

    },

    activate: function () {

        this.items.removeClass("active");

        if (this.currentIndex < 0)
            return;

        const row = this.items.eq(this.currentIndex);

        row.addClass("active");

        row[0].scrollIntoView({

            behavior: "smooth",

            block: "nearest"

        });

    }

};

/* Initialize */

$(function () {

    HS.init();

});

})(apex.jQuery);