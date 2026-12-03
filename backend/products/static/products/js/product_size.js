
document.addEventListener("DOMContentLoaded", function () {

    const sizeType = document.getElementById("id_size_type");

    const minSizeRow = document.querySelector(".form-row.field-min_size");
    const maxSizeRow = document.querySelector(".form-row.field-max_size");

    if (!sizeType || !minSizeRow || !maxSizeRow) {
        return;
    }

    function toggleSizeFields() {

        const isRange = sizeType.value === "range";

        minSizeRow.style.display = isRange ? "" : "none";
        maxSizeRow.style.display = isRange ? "" : "none";

        if (!isRange) {
            document.getElementById("id_min_size").value = "";
            document.getElementById("id_max_size").value = "";
        }
    }

    sizeType.addEventListener("change", toggleSizeFields);

    toggleSizeFields();

});
