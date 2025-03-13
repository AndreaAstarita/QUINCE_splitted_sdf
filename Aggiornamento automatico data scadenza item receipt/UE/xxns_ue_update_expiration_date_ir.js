/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
define(['N/record', 'N/search', 'N/format', 'N/log'], function (record, search, format, log) {

    function beforeSubmit(context) {
        // Verifica che il record sia un Item Receipt
        if (context.newRecord.type !== 'itemreceipt') {
            return; // Esci dalla funzione se non è un Item Receipt
        }
        
        var newRecord = context.newRecord;
        var lineCount = newRecord.getLineCount({ sublistId: 'item' });

        for (var i = 0; i < lineCount; i++) {
            var inventoryDetail = newRecord.getSublistSubrecord({
                sublistId: 'item',
                fieldId: 'inventorydetail',
                line: i
            });

            var detailLineCount = inventoryDetail.getLineCount({ sublistId: 'inventoryassignment' });

            for (var j = 0; j < detailLineCount; j++) {
                var item = newRecord.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i });
                var inventoryNumber = inventoryDetail.getSublistValue({
                    sublistId: 'inventoryassignment',
                    fieldId: 'receiptinventorynumber',
                    line: j
                });
                log.debug("inventoryNumber", inventoryNumber);
                var expirationDate = inventoryDetail.getSublistValue({
                    sublistId: 'inventoryassignment',
                    fieldId: 'expirationdate',
                    line: j
                });
                log.debug("expirationDate", expirationDate);

                // Esegui la ricerca per ottenere la data di scadenza corretta
                var searchResult = search.create({
                    type: 'inventorydetail',
                    filters: [
                        ['item', 'is', item],
                        "AND",
                        ["inventorynumber.inventorynumber", "is", inventoryNumber]
                    ],
                    columns: ['expirationdate']
                }).run().getRange({ start: 0, end: 1 });

                if (searchResult.length > 0) {
                    var correctExpirationDate = searchResult[0].getValue({ name: 'expirationdate' });
                    log.debug("correctExpirationDate", correctExpirationDate);

                    if (expirationDate !== correctExpirationDate) {
                        // Converti la data corretta in un oggetto Date
                        var correctDateObj = new Date(correctExpirationDate);
                        log.debug("correctDateObj", correctDateObj);

                        // // Formatta la data nel formato DD/MM/YYYY
                        // var formattedDate = format.format({
                        //     value: correctDateObj,
                        //     type: format.Type.DATE
                        // });
                        // log.debug("formattedDate", formattedDate);

                        inventoryDetail.setSublistValue({
                            sublistId: 'inventoryassignment',
                            fieldId: 'expirationdate',
                            line: j,
                            value: correctDateObj
                        });
                    }
                } else {
                    log.debug("Nessun risultato trovato per item e inventoryNumber", item + " - " + inventoryNumber);
                }
            }
        }
    }

    return {
        beforeSubmit: beforeSubmit
    };
});