/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 */
define(['N/record', 'N/ui/message'], function (record, message) {
    function saveRecord(context) {
        var currentRecord = context.currentRecord;
        var lineCount = currentRecord.getLineCount({ sublistId: 'expense' });

        for (var i = 0; i < lineCount; i++) {
            var taxCode = currentRecord.getSublistValue({
                sublistId: 'expense',
                fieldId: 'taxcode',
                line: i
            });

            var numbering_flow = currentRecord.getValue({
                name: "custbody_nexil_numb_flowref"
            });

            if (taxCode == '242' && (numbering_flow != '' || numbering_flow != 10)) { // cambiare con id proforma
                message.create({
                    title: 'Errore',
                    message: 'Per favore, cambia il codice IVA UNDEF sulle linee prima di salvare.',
                    type: message.Type.ERROR
                }).show();

                return false; // Blocca il salvataggio
            }
        }

        return true; // Permette il salvataggio
    }

    return {
        saveRecord: saveRecord
    };
});