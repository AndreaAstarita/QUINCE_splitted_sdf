/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 */
define(['N/record', 'N/ui/message', 'N/search', 'N/log'], function (record, message, search, log) {
    function saveRecord(context) {
        var currentRecord = context.currentRecord;
        
        // Controllo sulla sublist expense
        var expenseLineCount = currentRecord.getLineCount({ sublistId: 'expense' });
        for (var i = 0; i < expenseLineCount; i++) {
            var expenseTaxCode = currentRecord.getSublistValue({
                sublistId: 'expense',
                fieldId: 'taxcode',
                line: i
            });

            var numbering_flow = currentRecord.getValue({
                fieldId: "custbody_nexil_numb_flowref"
            });

            if (expenseTaxCode == '242' && (numbering_flow != '' || numbering_flow != 10)) {
                // message.create({
                //     title: 'Errore',
                //     message: 'Per favore, cambia il codice IVA UNDEF sulle linee di spesa prima di salvare.',
                //     type: message.Type.WARNING
                // }).show();
                alert('Per favore, cambia il codice IVA UNDEF sulle linee degli articoli prima di salvare.');

                // return false; // Blocca il salvataggio
            }
        }

        // Controllo sulla sublist item
        var itemLineCount = currentRecord.getLineCount({ sublistId: 'item' });
        for (var j = 0; j < itemLineCount; j++) {
            var itemTaxCode = currentRecord.getSublistValue({
                sublistId: 'item',
                fieldId: 'taxcode',
                line: j
            });

            if (itemTaxCode == '242' && (numbering_flow != '' || numbering_flow != 10)) {
                // message.create({
                //     title: 'Errore',
                //     message: 'Per favore, cambia il codice IVA UNDEF sulle linee degli articoli prima di salvare.',
                //     type: message.Type.WARNING
                // }).show();
                alert('Per favore, cambia il codice IVA UNDEF sulle linee degli articoli prima di salvare.');

                // return false; // Blocca il salvataggio
            }
        }

        // Controllo del campo final approver
        var finalApprover = currentRecord.getValue({
            fieldId: 'custbody_final_approver'
        });

        // Controllo se il record è nuovo o in modifica
        var isNewRecord = currentRecord.id === '';

        if (isNewRecord && !finalApprover) {
            // In creazione, se il campo final approver è vuoto
            alert('Si prega di selezionare un Final Approver prima di salvare.');
            // message.create({
            //     title: 'Errore',
            //     message: 'Si prega di selezionare un Final Approver prima di salvare.',
            //     type: message.Type.WARNING
            // }).show();

            // return false; // Blocca il salvataggio
        }

        if (!isNewRecord && !finalApprover) {
            // In modifica, cerco il record con rulesequence 1 per questa bill
            var approverSearch = search.create({
                type: 'customrecord_nsts_gaw_approver_list',
                filters: [
                    ['custrecord_nsts_gaw_po_rec_type', 'anyof', currentRecord.id],
                    'AND', 
                    ['custrecord_nsts_gaw_rulesequence', 'is', '1']
                ],
                columns: ['custrecord_nsts_gaw_approverlinestatus']
            });

            var searchResult = approverSearch.run().getRange({ start: 0, end: 1 });
            // log.debug("searchResult.length",searchResult.length)
            if (searchResult && searchResult.length > 0) {
                var approverLineStatus = searchResult[0].getValue({
                    name: 'custrecord_nsts_gaw_approverlinestatus'
                });

                // log.debug({
                //     title: 'Approver Line Status',
                //     details: approverLineStatus
                // });

                // Se lo status della linea approver è significativo
                if (!approverLineStatus && !finalApprover) {
                    alert('Si prega di selezionare un Final Approver prima di salvare.');
                    // message.create({
                    //     title: 'Errore',
                    //     message: 'Si prega di selezionare un Final Approver prima di salvare.',
                    //     type: message.Type.WARNING
                    // }).show();

                    // return false; // Blocca il salvataggio
                }
            }
            else if (searchResult.length == 0 && !finalApprover) {
                alert('Si prega di selezionare un Final Approver prima di salvare.');
                // message.create({
                //     title: 'Errore',
                //     message: 'Si prega di selezionare un Final Approver prima di salvare.',
                //     type: message.Type.WARNING
                // }).show();
        } 

            // return false; // Blocca il salvataggio
        }

        return true; // Permette il salvataggio
    }

    return {
        saveRecord: saveRecord
    };
});