// ======================================================
// OBȚINE CALEA DIN URL
// ======================================================

function obtineCaleStorage(url) {

    if (!url) {
        return null;
    }

    try {

        const marker =
            "/storage/v1/object/";

        const faraQuery = url.split(/[?#]/)[0];

        const index =
            faraQuery.indexOf(marker);

        if (index === -1) {

            return null;

        }


        const dupaMarker =
            faraQuery.substring(
                index + marker.length
            );


        const segmente =
            dupaMarker.split("/").filter(Boolean);


        if (segmente.length < 2) {

            return null;

        }


        const moduriAcces = ["public", "sign", "authenticated"];
        if (moduriAcces.includes(segmente[0]) && segmente.length < 3) {
            return null;
        }
        const caleSegmente =
            moduriAcces.includes(segmente[0])
                ? segmente.slice(2)
                : segmente.slice(1);


        if (!caleSegmente.length) {

            return null;

        }


        return decodeURIComponent(caleSegmente.join("/"));

    } catch (error) {

        console.error(
            "Eroare extragere cale:",
            error
        );

        return null;
    }
}


