/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 */
define(['N/record', 'N/ui/message', 'N/search', 'N/log'], function (record, message, search, log) {
    function saveRecord(context) {
        try {
            var currentRecord = context.currentRecord;

            // Controllo sulla sublist expense
            var expenseLineCount = currentRecord.getLineCount({ sublistId: 'expense' });
            var numbering_flow = currentRecord.getValue({
                fieldId: "custbody_nexil_numb_flowref"
            });
            
            for (var i = 0; i < expenseLineCount; i++) {
                var expenseTaxCode = currentRecord.getSublistValue({
                    sublistId: 'expense',
                    fieldId: 'taxcode',
                    line: i
                });

                if (expenseTaxCode == '242' && (numbering_flow != '' || numbering_flow != 10)) {
                    alert('Per favore, cambia il codice IVA UNDEF sulle linee degli articoli prima di salvare.');
                    // return false; // Commentato per non bloccare il salvataggio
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
                    alert('Per favore, cambia il codice IVA UNDEF sulle linee degli articoli prima di salvare.');
                    // return false; // Commentato per non bloccare il salvataggio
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
                message.create({
                    title: 'Errore',
                    message: 'Si prega di selezionare un Final Approver prima di salvare.',
                    type: message.Type.ERROR
                }).show();

                return false; // Blocca il salvataggio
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
                
                if (searchResult && searchResult.length > 0) {
                    var approverLineStatus = searchResult[0].getValue({
                        name: 'custrecord_nsts_gaw_approverlinestatus'
                    });

                    // Se lo status della linea approver è vuoto e non c'è final approver
                    if (!approverLineStatus && !finalApprover) {
                        message.create({
                            title: 'Errore',
                            message: 'Si prega di selezionare un Final Approver prima di salvare.',
                            type: message.Type.ERROR
                        }).show();

                        return false; // Blocca il salvataggio
                    }
                }
                else if (searchResult.length == 0 && !finalApprover) {
                    message.create({
                        title: 'Errore',
                        message: 'Si prega di selezionare un Final Approver prima di salvare.',
                        type: message.Type.ERROR
                    }).show();
                    
                    return false; // Blocca il salvataggio solo in questo caso
                }
                // Qui non c'è più il return false che bloccava sempre il salvataggio
            }

            return true; // Permette il salvataggio
        } catch (e) {
            log.debug(e.title, e.message);
            return false; // Aggiungo questo per sicurezza in caso di errori
        }
    }
    return {
        saveRecord: saveRecord
    };
});