/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 */
define(['N/record', 'N/log', 'N/task'], function (record, log, task) {
    function afterSubmit(scriptContext) {
        // Controlla se il record è stato creato
        // if (scriptContext.type === scriptContext.UserEventType.CREATE) {
            var newRecord = scriptContext.newRecord;
            var internalid_itemreceipt = newRecord.getValue("id");
            var linkWorkOrder = newRecord.getValue("custbodyxxns_linktworkorderjoin");

            // Verifica se il campo custbodyxxns_linktworkorderjoin è popolato
            if (linkWorkOrder) {
                var mrTask = task.create({
                    taskType: task.TaskType.MAP_REDUCE,
                    scriptId: "customscript_xxns_mr_inventory_detail_wo",
                    deploymentId: "customdeploy_xxns_mr_inventory_detail_wo"
                });
                // Aggiungi l'ID della ricevuta alle parametri del map/reduce
                mrTask.params = {
                    "custscript_internal_id_item_receipt": internalid_itemreceipt
                };
                // Invia il task map/reduce
                var mrTaskId = mrTask.submit();
                log.debug("mrTaskId", mrTaskId);
            } else {
                log.debug("Campo non popolato", "Il campo custbodyxxns_linktworkorderjoin non è popolato, quindi il task non verrà eseguito.");
            }
        // }
    }

    return {
        afterSubmit: afterSubmit
    };
});
