/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 */
define(['N/search', 'N/record'], function(search, record) {
    function saveRecord(context) {
        var currentRecord = context.currentRecord;
        var lineCount = currentRecord.getLineCount({ sublistId: 'item' });

        for (var i = 0; i < lineCount; i++) {
            var quantity = currentRecord.getSublistValue({
                sublistId: 'item',
                fieldId: 'quantity',
                line: i
            });

            var trandate = currentRecord.getValue({ fieldId: 'trandate' });

            var inventoryDetailSearch = search.load({
                id: 'customsearch1431'
            });

            inventoryDetailSearch.filters.push(search.createFilter({
                name: 'expirationdate',
                operator: search.Operator.ONORBEFORE,
                values: trandate
            }));

            var closestRecord = null;
            var minDateDiff = Infinity;

            inventoryDetailSearch.run().each(function(result) {
                var expirationDate = result.getValue({ name: 'expirationdate' });
                var dateDiff = Math.abs(new Date(trandate) - new Date(expirationDate));

                if (dateDiff < minDateDiff) {
                    minDateDiff = dateDiff;
                    closestRecord = result;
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

    return {
        saveRecord: saveRecord
    };
});