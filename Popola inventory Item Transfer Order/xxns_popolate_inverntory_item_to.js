/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 */
define(['N/search', 'N/record'], function (search, record) {
    function saveRecord(context) {
        var currentRecord = context.currentRecord;
        var lineCount = currentRecord.getLineCount({ sublistId: 'item' });

        for (var i = 0; i < lineCount; i++) {
            var quantity = currentRecord.getSublistValue({
                sublistId: 'item',
                fieldId: 'quantity',
                line: i
            });
            log.debug("quantity", quantity);

            var trandate = currentRecord.getValue({ fieldId: 'trandate' });
            log.debug("trandate", trandate);

            var item = currentRecord.getSublistValue({
                sublistId: 'item',
                fieldId: 'item',
                line: i
            });
            log.debug("item", item);

            // Convertire la data in formato "dd/mm/yyyy"
            var formattedDate = formatDate(trandate);
            log.debug("formattedDate", formattedDate);

            var inventoryDetailSearch = search.load({
                id: 'customsearch1431'
            });

            // Aggiungere i filtri per expirationdate e item
            inventoryDetailSearch.filters.push(search.createFilter({
                name: 'expirationdate',
                operator: search.Operator.ONORAFTER,
                values: [formattedDate]
            }));

            inventoryDetailSearch.filters.push(search.createFilter({
                name: 'item',
                operator: search.Operator.ANYOF,
                values: [item]
            }));

            log.debug("inventoryDetailSearch", inventoryDetailSearch);

            var closestRecord = null;
            log.debug("closestRecord", closestRecord);
            var minDateDiff = Infinity;
            log.debug("minDateDiff", minDateDiff);

            inventoryDetailSearch.run().each(function (result) {
                var expirationDate = result.getValue({ name: 'expirationdate' });
                log.debug("expirationDate", expirationDate);
                var dateDiff = Math.abs(new Date(trandate) - new Date(expirationDate));
                log.debug("dateDiff", dateDiff);

                if (dateDiff < minDateDiff) {
                    minDateDiff = dateDiff;
                    closestRecord = result;
                    log.debug("closestRecord", closestRecord);
                    log.debug("closestRecord.id", closestRecord.id);
                }

                return true;
            });

            if (closestRecord) {
                currentRecord.setSublistValue({
                    sublistId: 'item',
                    fieldId: 'inventorydetail',
                    line: i,
                    value: closestRecord.id
                });
            }
        }

        return true;
    }

    // Funzione per formattare la data in "dd/mm/yyyy"
    function formatDate(date) {
        var d = new Date(date);
        var day = ('0' + d.getDate()).slice(-2);
        var month = ('0' + (d.getMonth() + 1)).slice(-2);
        var year = d.getFullYear();
        return day + '/' + month + '/' + year;
    }

    return {
        saveRecord: saveRecord
    };
});
