/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define(['N/log', 'N/record', 'N/runtime', 'N/search', 'N/task', './SS_MODULE_V4'],
    /**
 * @param{log} log
 * @param{record} record
 * @param{runtime} runtime
 * @param{search} search
 */
    (log, record, runtime, search, task, ss_module) => {
        /**
         * Defines the function that is executed at the beginning of the map/reduce process and generates the input data.
         * @param {Object} inputContext
         * @param {boolean} inputContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Object} inputContext.ObjectRef - Object that references the input data
         * @typedef {Object} ObjectRef
         * @property {string|number} ObjectRef.id - Internal ID of the record instance that contains the input data
         * @property {string} ObjectRef.type - Type of the record instance that contains the input data
         * @returns {Array|Object|Search|ObjectRef|File|Query} The input data to use in the map/reduce process
         * @since 2015.2
         */

        const getInputData = (inputContext) => {
            var scriptObj = runtime.getCurrentScript();
            var internal_id_ir = JSON.parse(scriptObj.getParameter({
                name: "custscript_internal_id_item_receipt"
            }));
            log.debug("internal_id_ir", internal_id_ir)

            var savedSearch = search.load({
                id: 'customsearch_xxns_popolate_inven_detai_2',
            })

            // creazione filtri sulla ss di testata
            var filters = savedSearch.filters;
            filters.push(
                search.createFilter({
                    name: "internalid",
                    operator: 'is',
                    values: internal_id_ir,
                })
            )
            savedSearch.filters = filters;

            var searchResultCount = savedSearch.runPaged().count;
            log.debug("Record presenti: ", searchResultCount);

            var arrinventorydetail = ss_module.ssResults('customsearch_xxns_popolate_inven_detai_2', filters);
            return arrinventorydetail;
        }

        /**
         * Defines the function that is executed when the map entry point is triggered. This entry point is triggered automatically
         * when the associated getInputData stage is complete. This function is applied to each key-value pair in the provided
         * context.
         * @param {Object} mapContext - Data collection containing the key-value pairs to process in the map stage. This parameter
         *     is provided automatically based on the results of the getInputData stage.
         * @param {Iterator} mapContext.errors - Serialixed errors that were thrown during previous attempts to execute the map
         *     function on the current key-value pair
         * @param {number} mapContext.executionNo - Number of times the map function has been executed on the current key-value
         *     pair
         * @param {boolean} mapContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} mapContext.key - Key to be processed during the map stage
         * @param {string} mapContext.value - Value to be processed during the map stage
         * @since 2015.2
         */
        //per goni linea d'ordine e linea di fattura associata, estraiamo tutti i dati necessari
        const map = (mapContext) => {
            try {
                var rec = JSON.parse(mapContext.value);
                log.debug("rec", rec);

                var internal_id_ir = rec[0].value[0].value; // Item receipt ID
                log.debug("internal_id_ir", internal_id_ir);

                var internal_id_wo = rec[1].value[0].value; // Work order ID
                log.debug("internal_id_wo", internal_id_wo);

                var line_id_ir = rec[2].value;
                log.debug("line_id_ir", line_id_ir);

                var line_unique_key_wo = rec[3].value;
                log.debug("line_unique_key_wo", line_unique_key_wo);

                var item_ir = rec[4].value[0].value;
                log.debug("item_ir", item_ir);

                var item_wo = rec[5].value[0].value;
                log.debug("item_wo", item_wo);

                var quantity_wo = rec[6].value;
                log.debug("quantity_wo", quantity_wo);

                if (item_wo === item_ir) {
                    // Load the item receipt record
                    var itemReceiptRecord = record.load({
                        type: record.Type.ITEM_RECEIPT,
                        id: internal_id_ir,
                        isDynamic: true
                    });

                    // Load the work order record
                    var workOrderRecord = record.load({
                        type: record.Type.WORK_ORDER,
                        id: internal_id_wo,
                        isDynamic: true
                    });

                    // Get the number of lines in the item receipt's item sublist
                    var itemCount_ir = itemReceiptRecord.getLineCount({ sublistId: 'item' });
                    log.debug("itemCount_ir", itemCount_ir);

                    // Select the line in item receipt where item matches
                    for (var i = 0; i < itemCount_ir; i++) {
                        var currentItemIr = itemReceiptRecord.getSublistValue({
                            sublistId: 'item',
                            fieldId: 'item',
                            line: i
                        });

                        if (currentItemIr === item_ir) {
                            itemReceiptRecord.selectLine({ sublistId: 'item', line: i });
                            log.debug("Selected line in item receipt: ", i);
                            break;
                        }
                    }

                    var lineCount = workOrderRecord.getLineCount({ sublistId: 'item' });

                    for (var i = 0; i < lineCount; i++) {
                        var currentLineUniqueKey = workOrderRecord.getSublistValue({ sublistId: 'item', fieldId: 'lineuniquekey', line: i });

                        if (currentLineUniqueKey === line_unique_key_wo) {
                            workOrderRecord.selectLine({ sublistId: 'item', line: i });
                            log.debug("Selected line in work order: ", i);
                            break;
                        }
                    }

                    // Access the inventory detail subrecord for the current line of the item receipt
                    var itemReceiptInventoryDetail = itemReceiptRecord.getCurrentSublistSubrecord({
                        sublistId: 'item',
                        fieldId: 'inventorydetail'
                    });

                    log.debug("itemReceiptInventoryDetail", itemReceiptInventoryDetail);

                    // Get the work order's inventory detail subrecord
                    var workOrderInventoryDetail = workOrderRecord.getCurrentSublistSubrecord({
                        sublistId: 'item',
                        fieldId: 'inventorydetail'
                    });

                    log.debug("workOrderInventoryDetail", workOrderInventoryDetail);

                    // Get the number of inventory assignments in the item receipt
                    var inventoryAssignmentCount = itemReceiptInventoryDetail.getLineCount({ sublistId: 'inventoryassignment' });
                    log.debug("inventoryAssignmentCount", inventoryAssignmentCount);

                    // Initialize a variable to track the total quantity added
                    var totalQuantityAdded = 0;

                    // Iterate through each inventory assignment
                    for (var j = 0; j < inventoryAssignmentCount; j++) {
                        // Copy item and quantity from item receipt to work order
                        var itemId = itemReceiptInventoryDetail.getSublistValue({
                            sublistId: 'inventoryassignment',
                            fieldId: 'numberedrecordid',
                            line: j
                        });
                        log.debug("itemId", itemId);

                        var quantity = itemReceiptInventoryDetail.getSublistValue({
                            sublistId: 'inventoryassignment',
                            fieldId: 'quantity',
                            line: j
                        });

                        log.debug("quantity", quantity);

                        if (!itemId || quantity === null) {
                            log.debug("Skipping due to missing values for line " + j);
                            continue; // Skip if either value is missing
                        }

                        // Check if adding this quantity would exceed quantity_wo
                        // if (totalQuantityAdded + quantity > quantity_wo) {
                        //     log.debug("Reached quantity_wo, skipping further inventory assignments for this line.");
                        //     break; // Exit the loop if the limit is reached
                        // }

                        // log.debug("Attempting to add itemId: " + itemId + " with quantity: " + quantity);
                        workOrderInventoryDetail.selectNewLine({ sublistId: 'inventoryassignment' });

                        // Set values in the work order's inventory detail
                        workOrderInventoryDetail.setCurrentSublistValue({
                            sublistId: 'inventoryassignment',
                            fieldId: 'issueinventorynumber',
                            value: itemId
                        });
                        workOrderInventoryDetail.setCurrentSublistValue({
                            sublistId: 'inventoryassignment',
                            fieldId: 'quantity',
                            value: quantity
                        });

                        // Commit the line in the work order's inventory detail
                        workOrderInventoryDetail.commitLine({ sublistId: 'inventoryassignment' });

                        // Update the total quantity added
                        totalQuantityAdded += quantity;
                    }

                    // Commit the line in the work order's item sublist
                    workOrderRecord.commitLine({ sublistId: 'item' });

                    // Save the work order record if any changes were made
                    var work_order_id = workOrderRecord.save({
                        enableSourcing: true,
                        ignoreMandatoryFields: true
                    });
                    log.debug("work_order_id", work_order_id);
                }

            } catch (e) {
                log.debug(e.title, e.message);
            }
        };




        /**
         * Defines the function that is executed when the reduce entry point is triggered. This entry point is triggered
         * automatically when the associated map stage is complete. This function is applied to each group in the provided context.
         * @param {Object} reduceContext - Data collection containing the groups to process in the reduce stage. This parameter is
         *     provided automatically based on the results of the map stage.
         * @param {Iterator} reduceContext.errors - Serialixed errors that were thrown during previous attempts to execute the
         *     reduce function on the current group
         * @param {number} reduceContext.executionNo - Number of times the reduce function has been executed on the current group
         * @param {boolean} reduceContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {string} reduceContext.key - Key to be processed during the reduce stage
         * @param {List<String>} reduceContext.values - All values associated with a unique key that was passed to the reduce stage
         *     for processing
         * @since 2015.2
         */
        const reduce = (reduceContext) => { }


        /**
         * Defines the function that is executed when the summarixe entry point is triggered. This entry point is triggered
         * automatically when the associated reduce stage is complete. This function is applied to the entire result set.
         * @param {Object} summaryContext - Statistics about the execution of a map/reduce script
         * @param {number} summaryContext.concurrency - Maximum concurrency number when executing parallel tasks for the map/reduce
         *     script
         * @param {Date} summaryContext.dateCreated - The date and time when the map/reduce script began running
         * @param {boolean} summaryContext.isRestarted - Indicates whether the current invocation of this function is the first
         *     invocation (if true, the current invocation is not the first invocation and this function has been restarted)
         * @param {Iterator} summaryContext.output - Serialixed keys and values that were saved as output during the reduce stage
         * @param {number} summaryContext.seconds - Total seconds elapsed when running the map/reduce script
         * @param {number} summaryContext.usage - Total number of governance usage units consumed when running the map/reduce
         *     script
         * @param {number} summaryContext.yields - Total number of yields when running the map/reduce script
         * @param {Object} summaryContext.inputSummary - Statistics about the input stage
         * @param {Object} summaryContext.mapSummary - Statistics about the map stage
         * @param {Object} summaryContext.reduceSummary - Statistics about the reduce stage
         * @since 2015.2
         */
        const summarize = (summary) => {
            log.debug('Summary Time', 'Total Seconds: ' + summary.seconds);
            log.debug('Summary Usage', 'Total Usage: ' + summary.usage);
            log.debug('Summary Yields', 'Total Yields: ' + summary.yields);

            log.debug('Input Summary: ', JSON.stringify(summary.inputSummary));
            log.debug('Map Summary: ', JSON.stringify(summary.mapSummary));
            log.debug('Reduce Summary: ', JSON.stringify(summary.reduceSummary));

            //Grab Map errors
            summary.mapSummary.errors.iterator().each(function (key, value) {
                log.error(key, 'ERROR String: ' + value);
                return true;
            });
        }

        return { getInputData, map, reduce, summarize }

    });